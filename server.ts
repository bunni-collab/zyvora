import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  getDefaultHeroBanners,
  getDefaultHomepageSections,
  getDefaultPromoBanner,
  getDefaultSocialLinks,
  readDb,
  recalculateCustomerStats,
  updateDb,
} from './server/store.ts';
import {
  checkLoginRateLimit,
  claimInitialAdminPassword,
  createAdminSession,
  extractBearerToken,
  getAdminUsername,
  getValidSession,
  needsAdminSetup,
  requireAdmin,
  resetLoginRateLimit,
  revokeAdminSession,
  verifyAdminCredentials,
} from './server/auth.ts';
import { isSmtpConfigured, sendOwnerOrderNotification } from './server/email.ts';
import type {
  AdminStats,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  Product,
  PublicStoreConfig,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];
const ALLOWED_PAYMENT_STATUSES: PaymentStatus[] = ['Unpaid', 'Paid', 'Refunded'];

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function generateTrackingNumber(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `ZYV-${year}-${suffix}`;
}

function normalizePhone(raw: string): string {
  return raw.replace(/[^0-9]/g, '');
}

// Protect spreadsheet exports from CSV formula injection
function csvCell(value: unknown): string {
  let str = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

const safeImageSchema = z.string().min(1).max(500).refine(isSafeImageUrl, {
  message: 'Invalid image URL.',
});

const productVariantSchema = z.object({
  id: z.string().min(1).max(60),
  colorName: z.string().min(1).max(40),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{3,8}$/, 'Invalid hex color'),
  image: safeImageSchema,
  stock: z.number().int().min(0).max(100000),
});

const productSpecSchema = z.object({
  label: z.string().min(1).max(50),
  value: z.string().min(1).max(120),
});

const productPayloadSchema = z.object({
  name: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(2000),
  pricePkr: z.number().finite().min(1).max(10000000),
  compareAtPricePkr: z.number().finite().min(0).max(10000000).nullable().optional(),
  stock: z.number().int().min(0).max(100000),
  featured: z.boolean().optional().default(false),
  bestSeller: z.boolean().optional().default(false),
  rating: z.number().finite().min(0).max(5).optional().default(4.8),
  reviewCount: z.number().int().min(0).max(1000000).optional().default(0),
  defaultColor: z.string().trim().min(1).max(40),
  images: z.array(safeImageSchema).min(1).max(12),
  variants: z.array(productVariantSchema).min(1).max(12),
  specs: z.array(productSpecSchema).max(20).optional().default([]),
});

const categoryPayloadSchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(60),
  description: z.string().trim().max(300).optional().default(''),
  image: safeImageSchema,
  sortOrder: z.number().int().min(0).max(10000).optional(),
  enabled: z.boolean().optional().default(true),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Valid phone number is required')
    .max(25)
    .regex(/^[0-9+\-\s()]+$/, 'Invalid phone number format'),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default('')
    .refine((val) => !val || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val), {
      message: 'Please enter a valid email address.',
    }),
  city: z.string().trim().min(2, 'City is required').max(80),
  address: z.string().trim().min(8, 'Complete delivery address is required').max(500),
  notes: z.string().trim().max(500).optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(80),
        selectedColor: z.string().min(1).max(40),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, 'Cart cannot be empty')
    .max(25),
});

const supportSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(25)
    .regex(/^[0-9+\-\s()]+$/, 'Invalid phone number format'),
  message: z.string().trim().min(5, 'Please share a brief message').max(1500),
});

const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160),
});

const safeLinkSchema = z
  .string()
  .trim()
  .max(260)
  .refine(
    (val) =>
      !val ||
      (val.startsWith('/') && !val.startsWith('//')) ||
      val.startsWith('https://') ||
      val.startsWith('http://'),
    'Link must start with /, https://, or http://',
  );

const safeOptionalImageSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => !val || isSafeImageUrl(val), 'Invalid image URL');

const heroBannerSchema = z.object({
  id: z.string().trim().min(1).max(80),
  kicker: z.string().trim().max(80),
  headlineWhite: z.string().trim().min(1).max(80),
  headlineOrange: z.string().trim().max(80),
  description: z.string().trim().max(260),
  image: safeOptionalImageSchema,
  primaryCtaLabel: z.string().trim().max(40),
  primaryCtaLink: safeLinkSchema,
  secondaryCtaLabel: z.string().trim().max(40),
  secondaryCtaLink: safeLinkSchema,
  sideTag: z.string().trim().max(60),
  enabled: z.boolean(),
});

const promoBannerSchema = z.object({
  enabled: z.boolean(),
  kicker: z.string().trim().max(80),
  headlineWhite: z.string().trim().max(60),
  headlineOrange: z.string().trim().max(60),
  description: z.string().trim().max(220),
  image: safeOptionalImageSchema,
  buttonLabel: z.string().trim().max(40),
  buttonLink: safeLinkSchema,
  sideTag: z.string().trim().max(60),
});

const homepageSectionSchema = z.object({
  id: z.enum(['top_picks', 'best_sellers', 'new_arrivals', 'featured', 'special_deals']),
  title: z.string().trim().min(1).max(60),
  subtitle: z.string().trim().max(160),
  enabled: z.boolean(),
  sortOrder: z.number().int().min(1).max(20),
});

const socialLinksSchema = z.object({
  instagram: safeLinkSchema,
  facebook: safeLinkSchema,
  tiktok: safeLinkSchema,
  youtube: safeLinkSchema,
});

const settingsSchema = z.object({
  logoUrl: safeOptionalImageSchema.optional(),
  whatsappNumber: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[0-9]+$/, 'WhatsApp number must contain digits only with country code'),
  ownerEmail: z.string().trim().email().max(140),
  supportEmail: z.string().trim().email().max(140),
  freeShippingThresholdPkr: z.number().int().min(0).max(500000),
  shippingFeePkr: z.number().int().min(0).max(50000),
  announcementEnabled: z.boolean().optional(),
  announcementText: z.string().trim().min(3).max(160),
  announcementSecondary: z.string().trim().max(160).optional(),
  cityLabel: z.string().trim().min(2).max(100),
  aboutHeadline: z.string().trim().max(160).optional(),
  aboutDescription: z.string().trim().max(600).optional(),
  socialLinks: socialLinksSchema.optional(),
  heroBanners: z.array(heroBannerSchema).max(10).optional(),
  promoBanner: promoBannerSchema.optional(),
  homepageSections: z.array(homepageSectionSchema).max(10).optional(),
});

function computePublicConfig(): PublicStoreConfig {
  const { settings } = readDb();
  return {
    brandName: settings.brandName,
    logoUrl: settings.logoUrl || '',
    whatsappNumber: settings.whatsappNumber,
    supportEmail: settings.supportEmail,
    freeShippingThresholdPkr: settings.freeShippingThresholdPkr,
    shippingFeePkr: settings.shippingFeePkr,
    announcementEnabled: settings.announcementEnabled !== false,
    announcementText: settings.announcementText,
    announcementSecondary: settings.announcementSecondary || 'Order Today, Fast Dispatch Nationwide',
    cityLabel: settings.cityLabel,
    aboutHeadline: settings.aboutHeadline || 'Elevated essentials crafted for modern living.',
    aboutDescription:
      settings.aboutDescription ||
      'ZYVORA curates dependable, design-forward products across custom categories — delivered to your doorstep with Cash on Delivery and responsive support.',
    socialLinks: settings.socialLinks || getDefaultSocialLinks(),
    heroBanners:
      Array.isArray(settings.heroBanners) && settings.heroBanners.length > 0
        ? settings.heroBanners
        : getDefaultHeroBanners(),
    promoBanner: settings.promoBanner || getDefaultPromoBanner(),
    homepageSections:
      Array.isArray(settings.homepageSections) && settings.homepageSections.length > 0
        ? [...settings.homepageSections].sort((a, b) => a.sortOrder - b.sortOrder)
        : getDefaultHomepageSections(),
    emailConfigured: isSmtpConfigured(),
  };
}

function detectImageExtension(buffer: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR, { dotfiles: 'ignore', maxAge: '7d' }));

  // --- Public API ---
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, brand: 'ZYVORA' });
  });

  app.get('/api/config', (_req, res) => {
    res.json(computePublicConfig());
  });

  // Public categories: enabled only, sorted by sortOrder
  app.get('/api/categories', (_req, res) => {
    const db = readDb();
    const visible = db.categories
      .filter((c) => c.enabled !== false)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((cat) => ({
        ...cat,
        productCount: db.products.filter((p) => p.category === cat.id).length,
      }));
    res.json({ categories: visible });
  });

  app.get('/api/products', (req, res) => {
    const db = readDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
    const featured = req.query.featured === 'true';
    const bestSeller = req.query.bestSeller === 'true';

    let list = [...db.products];

    if (category && category !== 'all') {
      list = list.filter((p) => p.category.toLowerCase() === category);
    }
    if (featured) {
      list = list.filter((p) => p.featured);
    }
    if (bestSeller) {
      list = list.filter((p) => p.bestSeller);
    }
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search),
      );
    }

    switch (sort) {
      case 'price-asc':
        list.sort((a, b) => a.pricePkr - b.pricePkr);
        break;
      case 'price-desc':
        list.sort((a, b) => b.pricePkr - a.pricePkr);
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      default:
        list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || Number(b.featured) - Number(a.featured));
    }

    res.json({ products: list });
  });

  app.get('/api/products/:idOrSlug', (req, res) => {
    const key = req.params.idOrSlug;
    const db = readDb();
    const product = db.products.find((p) => p.id === key || p.slug === key);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  });

  // Authoritative server-side COD order creation + automatic Customer upsert
  app.post('/api/orders', async (req, res) => {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid order details.' });
      return;
    }

    const input = parsed.data;
    let creationError: string | null = null;
    let createdOrder: Order | null = null;
    let ownerEmail = '';

    updateDb((db) => {
      const resolvedItems: OrderItem[] = [];
      let subtotal = 0;

      for (const reqItem of input.items) {
        const product = db.products.find((p) => p.id === reqItem.productId);
        if (!product) {
          creationError = 'One or more products in your cart are no longer available.';
          return;
        }
        const variant = product.variants.find(
          (v) => v.colorName.toLowerCase() === reqItem.selectedColor.toLowerCase(),
        );
        const availableStock = variant ? Math.min(variant.stock, product.stock) : product.stock;
        if (reqItem.quantity > availableStock) {
          creationError = `Insufficient stock for ${product.name} (${reqItem.selectedColor}). Only ${availableStock} left.`;
          return;
        }
        const unitPricePkr = Math.round(product.pricePkr);
        const lineTotalPkr = unitPricePkr * reqItem.quantity;
        subtotal += lineTotalPkr;
        resolvedItems.push({
          productId: product.id,
          productName: product.name,
          selectedColor: variant ? variant.colorName : product.defaultColor,
          unitPricePkr,
          quantity: reqItem.quantity,
          lineTotalPkr,
          image: variant ? variant.image : product.images[0] || '',
        });
      }

      // Deduct stock atomically
      for (const item of resolvedItems) {
        const product = db.products.find((p) => p.id === item.productId);
        if (product) {
          product.stock = Math.max(0, product.stock - item.quantity);
          const variant = product.variants.find((v) => v.colorName === item.selectedColor);
          if (variant) {
            variant.stock = Math.max(0, variant.stock - item.quantity);
          }
          product.updatedAt = new Date().toISOString();
        }
      }

      const shippingPkr =
        subtotal >= db.settings.freeShippingThresholdPkr ? 0 : db.settings.shippingFeePkr;
      const totalPkr = subtotal + shippingPkr;

      let trackingNumber = generateTrackingNumber();
      const existingSet = new Set(db.orders.map((o) => o.trackingNumber));
      while (existingSet.has(trackingNumber)) {
        trackingNumber = generateTrackingNumber();
      }

      const now = new Date().toISOString();
      const order: Order = {
        id: `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        trackingNumber,
        customerId: '',
        customerName: input.customerName,
        phone: input.phone,
        email: input.email || '',
        city: input.city,
        address: input.address,
        notes: input.notes,
        paymentMethod: 'COD',
        paymentStatus: 'Unpaid',
        status: 'Pending',
        items: resolvedItems,
        subtotalPkr: subtotal,
        shippingPkr,
        totalPkr,
        ownerEmailStatus: 'queued_no_smtp',
        createdAt: now,
        updatedAt: now,
      };

      db.orders.unshift(order);
      recalculateCustomerStats(db);
      createdOrder = order;
      ownerEmail = db.settings.ownerEmail;
    });

    if (creationError || !createdOrder) {
      res.status(409).json({ error: creationError || 'Unable to place order.' });
      return;
    }

    const emailStatus = await sendOwnerOrderNotification(createdOrder, ownerEmail);
    updateDb((db) => {
      const target = db.orders.find((o) => o.id === createdOrder!.id);
      if (target) target.ownerEmailStatus = emailStatus;
    });

    const finalOrder: Order = { ...(createdOrder as Order), ownerEmailStatus: emailStatus };
    res.status(201).json({ order: finalOrder });
  });

  // Guest order tracking (requires tracking number + phone match to protect PII)
  app.get('/api/orders/track', (req, res) => {
    const tracking =
      typeof req.query.trackingNumber === 'string' ? req.query.trackingNumber.trim().toUpperCase() : '';
    const phoneInput = typeof req.query.phone === 'string' ? normalizePhone(req.query.phone) : '';

    if (!tracking || tracking.length < 6) {
      res.status(400).json({ error: 'Please enter your ZYVORA tracking number.' });
      return;
    }
    if (phoneInput.length < 7) {
      res.status(400).json({ error: 'Please enter the phone number used when placing the order.' });
      return;
    }

    const db = readDb();
    const order = db.orders.find((o) => o.trackingNumber.toUpperCase() === tracking);
    if (!order) {
      res.status(404).json({ error: 'No order found with that tracking number.' });
      return;
    }

    const storedPhone = normalizePhone(order.phone);
    if (storedPhone !== phoneInput && !storedPhone.endsWith(phoneInput.slice(-7))) {
      res.status(403).json({ error: 'Phone number does not match this tracking number.' });
      return;
    }

    res.json({
      order: {
        trackingNumber: order.trackingNumber,
        customerName: order.customerName,
        city: order.city,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        status: order.status,
        items: order.items,
        subtotalPkr: order.subtotalPkr,
        shippingPkr: order.shippingPkr,
        totalPkr: order.totalPkr,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  });

  // Support submission
  app.post('/api/support', (req, res) => {
    const parsed = supportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid support request.' });
      return;
    }
    const now = new Date().toISOString();
    const message = updateDb((db) => {
      const entry = {
        id: crypto.randomUUID(),
        name: parsed.data.name,
        phone: parsed.data.phone,
        message: parsed.data.message,
        status: 'New' as const,
        createdAt: now,
        updatedAt: now,
      };
      db.supportMessages.unshift(entry);
      return entry;
    });
    res.status(201).json({ message });
  });

  // Newsletter signup
  app.post('/api/newsletter', (req, res) => {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email.' });
      return;
    }
    const emailLower = parsed.data.email.toLowerCase();
    const result = updateDb((db) => {
      const exists = db.newsletterSubscribers.some((s) => s.email === emailLower);
      if (exists) return { alreadySubscribed: true };
      db.newsletterSubscribers.unshift({
        id: crypto.randomUUID(),
        email: emailLower,
        createdAt: new Date().toISOString(),
      });
      return { alreadySubscribed: false };
    });
    res.status(result.alreadySubscribed ? 200 : 201).json(result);
  });

  // --- Admin Auth ---
  app.get('/api/admin/status', (_req, res) => {
    res.json({
      needsSetup: needsAdminSetup(),
      usernameHint: getAdminUsername(),
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const schema = z.object({
      username: z.string().trim().min(3).max(40),
      password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup input.' });
      return;
    }
    const claimed = claimInitialAdminPassword(parsed.data.username, parsed.data.password);
    if (!claimed.ok) {
      res.status(409).json({ error: claimed.error });
      return;
    }
    const session = createAdminSession(getAdminUsername());
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      admin: { username: getAdminUsername() },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many failed attempts. Please wait a few minutes.' });
      return;
    }
    const schema = z.object({
      username: z.string().trim().min(1).max(60),
      password: z.string().min(1).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter both username and password.' });
      return;
    }
    if (!verifyAdminCredentials(parsed.data.username, parsed.data.password)) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }
    resetLoginRateLimit(ip);
    const session = createAdminSession(getAdminUsername());
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      admin: { username: getAdminUsername() },
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) revokeAdminSession(token);
    res.json({ ok: true });
  });

  app.get('/api/admin/session', (req, res) => {
    const session = getValidSession(extractBearerToken(req));
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({ authenticated: true, admin: { username: session.username }, expiresAt: session.expiresAt });
  });

  // --- Protected Admin Statistics ---
  app.get('/api/admin/stats', requireAdmin, (_req, res) => {
    const db = readDb();
    const totalSalesPkr = db.orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((acc, o) => acc + o.totalPkr, 0);
    const latestOrder = db.orders[0] || null;
    const stats: AdminStats = {
      totalCustomers: db.customers.length,
      totalCategories: db.categories.length,
      totalProducts: db.products.length,
      totalOrders: db.orders.length,
      totalSalesPkr,
      pendingOrders: db.orders.filter((o) => o.status === 'Pending').length,
      deliveredOrders: db.orders.filter((o) => o.status === 'Delivered').length,
      cancelledOrders: db.orders.filter((o) => o.status === 'Cancelled').length,
      lowStockProducts: db.products.filter((p) => p.stock <= 5).length,
      newSupportMessages: db.supportMessages.filter((m) => m.status === 'New').length,
      newsletterCount: db.newsletterSubscribers.length,
      latestOrderId: latestOrder ? latestOrder.id : null,
      latestOrderTracking: latestOrder ? latestOrder.trackingNumber : null,
    };
    res.json({ stats });
  });

  // --- Protected Category Management ---
  app.get('/api/admin/categories', requireAdmin, (_req, res) => {
    const db = readDb();
    const all = [...db.categories]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((cat) => ({
        ...cat,
        enabled: cat.enabled !== false,
        productCount: db.products.filter((p) => p.category === cat.id).length,
      }));
    res.json({ categories: all });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const parsed = categoryPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category.' });
      return;
    }
    const result = updateDb((db) => {
      const id = slugify(parsed.data.name);
      if (!id) return { error: 'Category name must contain letters or numbers.' };
      if (db.categories.some((c) => c.id === id)) {
        return { error: 'A category with this name already exists.' };
      }
      const nextSort =
        typeof parsed.data.sortOrder === 'number'
          ? parsed.data.sortOrder
          : db.categories.reduce((m, c) => Math.max(m, c.sortOrder || 0), 0) + 1;
      const cat = {
        id,
        name: parsed.data.name,
        description: parsed.data.description,
        image: parsed.data.image,
        sortOrder: nextSort,
        enabled: parsed.data.enabled !== false,
      };
      db.categories.push(cat);
      return { category: { ...cat, productCount: 0 } };
    });
    if ('error' in result) {
      res.status(409).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const parsed = categoryPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category update.' });
      return;
    }
    const id = req.params.id;
    const updated = updateDb((db) => {
      const cat = db.categories.find((c) => c.id === id);
      if (!cat) return null;
      cat.name = parsed.data.name;
      cat.description = parsed.data.description;
      cat.image = parsed.data.image;
      cat.enabled = parsed.data.enabled !== false;
      if (typeof parsed.data.sortOrder === 'number') {
        cat.sortOrder = parsed.data.sortOrder;
      }
      return {
        ...cat,
        productCount: db.products.filter((p) => p.category === cat.id).length,
      };
    });
    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category: updated });
  });

  app.post('/api/admin/categories/reorder', requireAdmin, (req, res) => {
    const schema = z.object({ orderedIds: z.array(z.string().min(1)).min(1).max(200) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reorder payload.' });
      return;
    }
    const categories = updateDb((db) => {
      const orderMap = new Map(parsed.data.orderedIds.map((cid, idx) => [cid, idx + 1]));
      for (const cat of db.categories) {
        const nextIdx = orderMap.get(cat.id);
        if (nextIdx !== undefined) {
          cat.sortOrder = nextIdx;
        }
      }
      return [...db.categories]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((cat) => ({
          ...cat,
          productCount: db.products.filter((p) => p.category === cat.id).length,
        }));
    });
    res.json({ categories });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const reassignTo =
      typeof req.query.reassignTo === 'string'
        ? req.query.reassignTo.trim()
        : typeof req.body?.reassignTo === 'string'
        ? req.body.reassignTo.trim()
        : '';

    const result = updateDb((db) => {
      const exists = db.categories.some((c) => c.id === id);
      if (!exists) return { status: 404, error: 'Category not found.' };

      const assignedProducts = db.products.filter((p) => p.category === id);
      if (assignedProducts.length > 0) {
        if (!reassignTo || reassignTo === id) {
          return {
            status: 409,
            error: `This category has ${assignedProducts.length} product(s). Select another category to reassign them before deleting.`,
          };
        }
        const targetCat = db.categories.find((c) => c.id === reassignTo);
        if (!targetCat) {
          return { status: 400, error: 'Target reassignment category not found.' };
        }
        const now = new Date().toISOString();
        for (const p of assignedProducts) {
          p.category = targetCat.id;
          p.updatedAt = now;
        }
      }

      db.categories = db.categories.filter((c) => c.id !== id);
      return { status: 200, ok: true, reassignedCount: assignedProducts.length };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ ok: true, reassignedCount: result.reassignedCount });
  });

  // --- Protected Product Management ---
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data.' });
      return;
    }
    const now = new Date().toISOString();
    const result = updateDb((db) => {
      if (!db.categories.some((c) => c.id === parsed.data.category)) {
        return { error: 'Selected category does not exist.' };
      }
      const baseSlug = slugify(parsed.data.name) || 'zyvora-product';
      const uniqueSuffix = crypto.randomBytes(2).toString('hex');
      const slug = db.products.some((p) => p.slug === baseSlug) ? `${baseSlug}-${uniqueSuffix}` : baseSlug;
      const newProduct: Product = {
        id: `zyv-${crypto.randomBytes(4).toString('hex')}`,
        slug,
        ...parsed.data,
        pricePkr: Math.round(parsed.data.pricePkr),
        compareAtPricePkr:
          parsed.data.compareAtPricePkr != null ? Math.round(parsed.data.compareAtPricePkr) : null,
        createdAt: now,
        updatedAt: now,
      };
      db.products.unshift(newProduct);
      return { product: newProduct };
    });
    if ('error' in result) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const parsed = productPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product data.' });
      return;
    }
    const id = req.params.id;
    const result = updateDb((db) => {
      if (!db.categories.some((c) => c.id === parsed.data.category)) {
        return { status: 400, error: 'Selected category does not exist.' };
      }
      const idx = db.products.findIndex((p) => p.id === id);
      if (idx === -1) return { status: 404, error: 'Product not found.' };
      const existing = db.products[idx];
      const next: Product = {
        ...existing,
        ...parsed.data,
        pricePkr: Math.round(parsed.data.pricePkr),
        compareAtPricePkr:
          parsed.data.compareAtPricePkr != null ? Math.round(parsed.data.compareAtPricePkr) : null,
        updatedAt: new Date().toISOString(),
      };
      db.products[idx] = next;
      return { status: 200, product: next };
    });
    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ product: result.product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const removed = updateDb((db) => {
      const before = db.products.length;
      db.products = db.products.filter((p) => p.id !== id);
      return db.products.length < before;
    });
    if (!removed) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // --- Protected Orders Management ---
  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const db = readDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom.trim() : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo.trim() : '';
    let orders = [...db.orders];

    if (status && status !== 'All') {
      orders = orders.filter((o) => o.status === status);
    }
    if (dateFrom) {
      orders = orders.filter((o) => o.createdAt.slice(0, 10) >= dateFrom);
    }
    if (dateTo) {
      orders = orders.filter((o) => o.createdAt.slice(0, 10) <= dateTo);
    }
    if (search) {
      orders = orders.filter(
        (o) =>
          o.id.toLowerCase().includes(search) ||
          o.trackingNumber.toLowerCase().includes(search) ||
          o.customerId.toLowerCase().includes(search) ||
          o.customerName.toLowerCase().includes(search) ||
          (o.email || '').toLowerCase().includes(search) ||
          o.phone.toLowerCase().includes(search) ||
          o.city.toLowerCase().includes(search),
      );
    }
    res.json({ orders });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const statusInput = req.body?.status as OrderStatus;
    if (!ALLOWED_ORDER_STATUSES.includes(statusInput)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const id = req.params.id;
    const updated = updateDb((db) => {
      const order = db.orders.find((o) => o.id === id);
      if (!order) return null;

      if (order.status !== 'Cancelled' && statusInput === 'Cancelled') {
        for (const item of order.items) {
          const product = db.products.find((p) => p.id === item.productId);
          if (product) {
            product.stock += item.quantity;
            const variant = product.variants.find((v) => v.colorName === item.selectedColor);
            if (variant) variant.stock += item.quantity;
            product.updatedAt = new Date().toISOString();
          }
        }
      } else if (order.status === 'Cancelled' && statusInput !== 'Cancelled') {
        for (const item of order.items) {
          const product = db.products.find((p) => p.id === item.productId);
          if (product) {
            product.stock = Math.max(0, product.stock - item.quantity);
            const variant = product.variants.find((v) => v.colorName === item.selectedColor);
            if (variant) variant.stock = Math.max(0, variant.stock - item.quantity);
            product.updatedAt = new Date().toISOString();
          }
        }
      }

      order.status = statusInput;
      order.updatedAt = new Date().toISOString();
      recalculateCustomerStats(db);
      return order;
    });
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  app.patch('/api/admin/orders/:id/payment', requireAdmin, (req, res) => {
    const paymentStatus = req.body?.paymentStatus as PaymentStatus;
    if (!ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
      res.status(400).json({ error: 'Invalid payment status.' });
      return;
    }
    const updated = updateDb((db) => {
      const order = db.orders.find((o) => o.id === req.params.id);
      if (!order) return null;
      order.paymentStatus = paymentStatus;
      order.updatedAt = new Date().toISOString();
      return order;
    });
    if (!updated) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    res.json({ order: updated });
  });

  // --- Protected Customer Details Management ---
  app.get('/api/admin/customers', requireAdmin, (req, res) => {
    const db = readDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    let customers = [...db.customers];
    if (search) {
      customers = customers.filter(
        (c) =>
          c.id.toLowerCase().includes(search) ||
          c.fullName.toLowerCase().includes(search) ||
          c.phone.toLowerCase().includes(search) ||
          (c.email || '').toLowerCase().includes(search) ||
          c.city.toLowerCase().includes(search),
      );
    }
    res.json({ customers });
  });

  app.get('/api/admin/customers/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const customer = db.customers.find((c) => c.id === req.params.id);
    if (!customer) {
      res.status(404).json({ error: 'Customer not found.' });
      return;
    }
    const history = db.orders.filter((o) => o.customerId === customer.id);
    res.json({ customer, orders: history });
  });

  // --- Protected CSV Exports (formula-injection sanitized) ---
  app.get('/api/admin/export/orders.csv', requireAdmin, (_req, res) => {
    const db = readDb();
    const headers = [
      'Order ID',
      'Tracking Number',
      'Customer ID',
      'Customer Name',
      'Phone',
      'Email',
      'City',
      'Delivery Address',
      'Items',
      'Subtotal (PKR)',
      'Delivery Charges (PKR)',
      'Total (PKR)',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Notes',
      'Order Date',
    ];
    const rows = db.orders.map((o) => {
      const itemsSummary = o.items
        .map((i) => `${i.productName} [${i.selectedColor}] x${i.quantity} @ PKR ${i.unitPricePkr}`)
        .join(' | ');
      return [
        o.id,
        o.trackingNumber,
        o.customerId,
        o.customerName,
        o.phone,
        o.email || '',
        o.city,
        o.address,
        itemsSummary,
        o.subtotalPkr,
        o.shippingPkr,
        o.totalPkr,
        o.paymentMethod,
        o.paymentStatus,
        o.status,
        o.notes || '',
        o.createdAt,
      ]
        .map(csvCell)
        .join(',');
    });
    const csv = [headers.map(csvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zyvora-orders.csv"');
    res.send(csv);
  });

  app.get('/api/admin/export/customers.csv', requireAdmin, (_req, res) => {
    const db = readDb();
    const headers = [
      'Customer ID',
      'Full Name',
      'Phone',
      'Email',
      'City',
      'Complete Address',
      'Total Orders',
      'Total Spent (PKR)',
      'Last Order Date',
    ];
    const rows = db.customers.map((c) =>
      [
        c.id,
        c.fullName,
        c.phone,
        c.email || '',
        c.city,
        c.address,
        c.totalOrders,
        c.totalSpentPkr,
        c.lastOrderAt,
      ]
        .map(csvCell)
        .join(','),
    );
    const csv = [headers.map(csvCell).join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="zyvora-customers.csv"');
    res.send(csv);
  });

  // --- Protected Support & Settings ---
  app.get('/api/admin/support', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({ messages: db.supportMessages });
  });

  app.patch('/api/admin/support/:id', requireAdmin, (req, res) => {
    const status = req.body?.status;
    if (!['New', 'In Progress', 'Resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const updated = updateDb((db) => {
      const msg = db.supportMessages.find((m) => m.id === req.params.id);
      if (!msg) return null;
      msg.status = status;
      msg.updatedAt = new Date().toISOString();
      return msg;
    });
    if (!updated) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ message: updated });
  });

  app.delete('/api/admin/support/:id', requireAdmin, (req, res) => {
    const removed = updateDb((db) => {
      const before = db.supportMessages.length;
      db.supportMessages = db.supportMessages.filter((m) => m.id !== req.params.id);
      return db.supportMessages.length < before;
    });
    if (!removed) {
      res.status(404).json({ error: 'Message not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({ settings: db.settings, emailConfigured: isSmtpConfigured() });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const parsed = settingsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
      return;
    }
    const settings = updateDb((db) => {
      db.settings = {
        ...db.settings,
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      return db.settings;
    });
    res.json({ settings, emailConfigured: isSmtpConfigured() });
  });

  app.patch('/api/admin/products/:id/flags', requireAdmin, (req, res) => {
    const schema = z.object({
      featured: z.boolean().optional(),
      bestSeller: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid product showcase flags.' });
      return;
    }
    const product = updateDb((db) => {
      const target = db.products.find((p) => p.id === req.params.id);
      if (!target) return null;
      if (typeof parsed.data.featured === 'boolean') target.featured = parsed.data.featured;
      if (typeof parsed.data.bestSeller === 'boolean') target.bestSeller = parsed.data.bestSeller;
      target.updatedAt = new Date().toISOString();
      return target;
    });
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product });
  });

  // Protected image upload endpoint (magic-byte validated, path-confined)
  app.post('/api/admin/uploads/image', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPG, and WebP images are supported.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
      return;
    }
    const detected = detectImageExtension(buffer);
    if (!detected) {
      res.status(400).json({ error: 'Uploaded file failed image verification.' });
      return;
    }
    const filename = `${crypto.randomUUID()}.${detected}`;
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const isHmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        host: '0.0.0.0',
        port: PORT,
        allowedHosts: true,
        hmr: !isHmrDisabled,
        ws: {
          server: httpServer,
        },
        watch: isHmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ZYVORA server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ZYVORA server:', err);
  process.exit(1);
});
