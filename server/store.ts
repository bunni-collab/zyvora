import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  Category,
  CustomerRecord,
  HeroBannerSlide,
  HomepageSectionConfig,
  NewsletterSubscriber,
  Order,
  Product,
  PromoBannerConfig,
  SocialLinks,
  StoreSettings,
  SupportMessage,
} from '../src/types.ts';

export interface ZyvoraDatabase {
  adminPasswordHash: string | null;
  categories: Category[];
  products: Product[];
  customers: CustomerRecord[];
  orders: Order[];
  supportMessages: SupportMessage[];
  newsletterSubscribers: NewsletterSubscriber[];
  settings: StoreSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'zyvora-db.json');

const IMG_HERO = '/src/assets/images/regenerated_image_1798260189494.png';
const IMG_WATCH_OBSIDIAN = '/src/assets/images/zyvora_watch_obsidian_1798256659298.jpg';
const IMG_WATCH_TITANIUM = '/src/assets/images/zyvora_watch_titanium_1798256659796.jpg';
const IMG_HEADPHONES = '/src/assets/images/zyvora_headphones_black_1798256661106.jpg';
const IMG_EARBUDS = '/src/assets/images/zyvora_earbuds_white_1798256660789.jpg';
const IMG_CHARGER = '/src/assets/images/zyvora_charger_dock_1798256661200.jpg';

export function getDefaultHeroBanners(): HeroBannerSlide[] {
  return [
    {
      id: 'hero-signature',
      kicker: 'Premium Lifestyle & Tech',
      headlineWhite: 'Better Gear.',
      headlineOrange: 'Bigger Possibilities.',
      description:
        'Discover curated everyday essentials, precision audio, smart wearables, and signature upgrades delivered nationwide.',
      image: IMG_HERO,
      primaryCtaLabel: 'Shop Now',
      primaryCtaLink: '/shop',
      secondaryCtaLabel: 'Explore Deals',
      secondaryCtaLink: '/deals',
      sideTag: 'Elevated Everyday Living',
      enabled: true,
    },
    {
      id: 'hero-wearables',
      kicker: 'New Season Drop',
      headlineWhite: 'Precision Time.',
      headlineOrange: 'Crafted To Move.',
      description:
        'Sapphire-glass displays, extended battery life, and brushed metallic finishes engineered for modern schedules.',
      image: IMG_WATCH_OBSIDIAN,
      primaryCtaLabel: 'Shop Wearables',
      primaryCtaLink: '/shop?category=smartwatches',
      secondaryCtaLabel: 'Track Order',
      secondaryCtaLink: '/track',
      sideTag: 'Engineered In Detail',
      enabled: true,
    },
    {
      id: 'hero-audio',
      kicker: 'Studio Acoustics',
      headlineWhite: 'Pure Sound.',
      headlineOrange: 'Zero Distraction.',
      description:
        'Active noise-cancelling headphones and featherweight wireless earbuds tuned for deep bass and crisp vocals.',
      image: IMG_HEADPHONES,
      primaryCtaLabel: 'Shop Audio',
      primaryCtaLink: '/shop?category=headphones',
      secondaryCtaLabel: 'Contact Support',
      secondaryCtaLink: '/support',
      sideTag: 'Unmatched Clarity',
      enabled: true,
    },
  ];
}

export function getDefaultPromoBanner(): PromoBannerConfig {
  return {
    enabled: true,
    kicker: 'Limited Time Offer',
    headlineWhite: 'Up to',
    headlineOrange: '40% Off',
    description: 'Signature collections & seasonal best sellers across Pakistan.',
    image: IMG_CHARGER,
    buttonLabel: 'Grab the Deal',
    buttonLink: '/deals',
    sideTag: 'More Style, Better Value',
  };
}

export function getDefaultHomepageSections(): HomepageSectionConfig[] {
  return [
    {
      id: 'top_picks',
      title: 'Top Picks for You',
      subtitle: 'Handpicked favorites loved by customers across Pakistan.',
      enabled: true,
      sortOrder: 1,
    },
    {
      id: 'best_sellers',
      title: 'Best Sellers',
      subtitle: 'Our highest-demand everyday essentials, restocked fresh.',
      enabled: true,
      sortOrder: 2,
    },
    {
      id: 'new_arrivals',
      title: 'New Arrivals',
      subtitle: 'Fresh releases added to the ZYVORA catalog.',
      enabled: true,
      sortOrder: 3,
    },
    {
      id: 'featured',
      title: 'Featured Products',
      subtitle: 'Curated spotlight selections chosen by our team.',
      enabled: true,
      sortOrder: 4,
    },
    {
      id: 'special_deals',
      title: 'Special Deals',
      subtitle: 'Save more on limited-stock discounted products.',
      enabled: true,
      sortOrder: 5,
    },
  ];
}

export function getDefaultSocialLinks(): SocialLinks {
  return {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    tiktok: 'https://tiktok.com',
    youtube: 'https://youtube.com',
  };
}

export function normalizePhoneKey(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function generateCustomerId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `CUST-${code}`;
}

export function recalculateCustomerStats(db: ZyvoraDatabase): void {
  const byCustomerId = new Map<string, CustomerRecord>();
  const byPhoneKey = new Map<string, CustomerRecord>();

  if (!Array.isArray(db.customers)) {
    db.customers = [];
  }

  for (const c of db.customers) {
    c.totalOrders = 0;
    c.totalSpentPkr = 0;
    byCustomerId.set(c.id, c);
    const key = normalizePhoneKey(c.phone);
    if (key) byPhoneKey.set(key, c);
  }

  // Chronological pass so latest address/email/name stays current without losing history
  const chronologicalOrders = [...db.orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const order of chronologicalOrders) {
    const pKey = normalizePhoneKey(order.phone);
    let customer =
      (order.customerId ? byCustomerId.get(order.customerId) : undefined) ||
      (pKey ? byPhoneKey.get(pKey) : undefined);

    if (!customer) {
      let id = generateCustomerId();
      while (byCustomerId.has(id)) {
        id = generateCustomerId();
      }
      customer = {
        id,
        fullName: order.customerName,
        phone: order.phone,
        email: order.email || '',
        city: order.city,
        address: order.address,
        totalOrders: 0,
        totalSpentPkr: 0,
        lastOrderAt: order.createdAt,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt || order.createdAt,
      };
      db.customers.push(customer);
      byCustomerId.set(customer.id, customer);
      if (pKey) byPhoneKey.set(pKey, customer);
    }

    order.customerId = customer.id;
    if (!order.paymentStatus) {
      order.paymentStatus = 'Unpaid';
    }

    customer.fullName = order.customerName;
    customer.phone = order.phone;
    if (order.email) customer.email = order.email;
    customer.city = order.city;
    customer.address = order.address;
    customer.totalOrders += 1;
    if (order.status !== 'Cancelled') {
      customer.totalSpentPkr += order.totalPkr;
    }
    if (!customer.lastOrderAt || order.createdAt > customer.lastOrderAt) {
      customer.lastOrderAt = order.createdAt;
    }
  }

  db.customers.sort((a, b) => (b.lastOrderAt || '').localeCompare(a.lastOrderAt || ''));
}

function migrateDatabaseInPlace(parsed: Partial<ZyvoraDatabase>): ZyvoraDatabase {
  const now = new Date().toISOString();
  const db = parsed as ZyvoraDatabase;

  if (!Array.isArray(db.categories)) db.categories = [];
  db.categories = db.categories.map((cat, idx) => ({
    ...cat,
    description: cat.description ?? '',
    sortOrder: typeof cat.sortOrder === 'number' ? cat.sortOrder : idx + 1,
    enabled: cat.enabled !== false,
  }));

  if (!Array.isArray(db.customers)) db.customers = [];
  if (!Array.isArray(db.orders)) db.orders = [];
  if (!Array.isArray(db.supportMessages)) db.supportMessages = [];
  if (!Array.isArray(db.newsletterSubscribers)) db.newsletterSubscribers = [];

  for (const order of db.orders) {
    if (!order.paymentStatus) order.paymentStatus = 'Unpaid';
    if (!order.email) order.email = '';
    if (!order.updatedAt) order.updatedAt = order.createdAt || now;
  }

  if (!db.settings) {
    db.settings = {
      brandName: 'ZYVORA',
      logoUrl: '',
      whatsappNumber: process.env.WHATSAPP_NUMBER || '923001234567',
      ownerEmail: process.env.OWNER_EMAIL || 'orders@zyvora.pk',
      supportEmail: process.env.OWNER_EMAIL || 'support@zyvora.pk',
      freeShippingThresholdPkr: 5000,
      shippingFeePkr: 250,
      announcementEnabled: true,
      announcementText: 'Free Shipping Across Pakistan on Orders Above PKR 5,000',
      announcementSecondary: 'Order Today, Fast Dispatch Nationwide',
      cityLabel: 'Lahore & Nationwide Pakistan',
      aboutHeadline: 'Elevated essentials crafted for modern living.',
      aboutDescription:
        'ZYVORA curates dependable, design-forward products across custom categories — delivered to your doorstep with Cash on Delivery and responsive support.',
      socialLinks: getDefaultSocialLinks(),
      heroBanners: getDefaultHeroBanners(),
      promoBanner: getDefaultPromoBanner(),
      homepageSections: getDefaultHomepageSections(),
      updatedAt: now,
    };
  } else {
    if (typeof db.settings.logoUrl !== 'string') db.settings.logoUrl = '';
    if (typeof db.settings.announcementEnabled !== 'boolean') db.settings.announcementEnabled = true;
    if (typeof db.settings.announcementSecondary !== 'string') {
      db.settings.announcementSecondary = 'Order Today, Fast Dispatch Nationwide';
    }
    if (!db.settings.aboutHeadline) {
      db.settings.aboutHeadline = 'Elevated essentials crafted for modern living.';
    }
    if (!db.settings.aboutDescription) {
      db.settings.aboutDescription =
        'ZYVORA curates dependable, design-forward products across custom categories — delivered to your doorstep with Cash on Delivery and responsive support.';
    }
    if (!db.settings.socialLinks) {
      db.settings.socialLinks = getDefaultSocialLinks();
    }
    if (!Array.isArray(db.settings.heroBanners) || db.settings.heroBanners.length === 0) {
      db.settings.heroBanners = getDefaultHeroBanners();
    }
    if (!db.settings.promoBanner) {
      db.settings.promoBanner = getDefaultPromoBanner();
    }
    if (!Array.isArray(db.settings.homepageSections) || db.settings.homepageSections.length === 0) {
      db.settings.homepageSections = getDefaultHomepageSections();
    }
  }

  recalculateCustomerStats(db);
  return db;
}

function createInitialSeed(): ZyvoraDatabase {
  const now = new Date().toISOString();
  return {
    adminPasswordHash: null,
    settings: {
      brandName: 'ZYVORA',
      logoUrl: '',
      whatsappNumber: process.env.WHATSAPP_NUMBER || '923001234567',
      ownerEmail: process.env.OWNER_EMAIL || 'orders@zyvora.pk',
      supportEmail: process.env.OWNER_EMAIL || 'support@zyvora.pk',
      freeShippingThresholdPkr: 5000,
      shippingFeePkr: 250,
      announcementEnabled: true,
      announcementText: 'Free Shipping Across Pakistan on Orders Above PKR 5,000',
      announcementSecondary: 'Order Today, Fast Dispatch Nationwide',
      cityLabel: 'Lahore & Nationwide Pakistan',
      aboutHeadline: 'Elevated essentials crafted for modern living.',
      aboutDescription:
        'ZYVORA curates dependable, design-forward products across custom categories — delivered to your doorstep with Cash on Delivery and responsive support.',
      socialLinks: getDefaultSocialLinks(),
      heroBanners: getDefaultHeroBanners(),
      promoBanner: getDefaultPromoBanner(),
      homepageSections: getDefaultHomepageSections(),
      updatedAt: now,
    },
    categories: [
      {
        id: 'smartwatches',
        name: 'Smartwatches',
        image: IMG_WATCH_OBSIDIAN,
        description: 'Precision AMOLED wearables built with brushed alloy frames and extended multi-day battery life.',
        sortOrder: 1,
        enabled: true,
      },
      {
        id: 'headphones',
        name: 'Headphones',
        image: IMG_HEADPHONES,
        description: 'Reference-grade active noise-cancelling over-ear acoustics for studio clarity anywhere.',
        sortOrder: 2,
        enabled: true,
      },
      {
        id: 'earbuds',
        name: 'Earbuds',
        image: IMG_EARBUDS,
        description: 'Featherweight wireless in-ear audio engineered with low-latency Bluetooth and deep vocal focus.',
        sortOrder: 3,
        enabled: true,
      },
      {
        id: 'accessories',
        name: 'Accessories',
        image: IMG_CHARGER,
        description: 'Magnetic charging stands and compact GaN fast-power hardware designed for minimal desks.',
        sortOrder: 4,
        enabled: true,
      },
    ],
    products: [
      {
        id: 'zyv-watch-series-10',
        slug: 'zyvora-watch-series-10',
        name: 'ZYVORA Watch Series 10',
        category: 'smartwatches',
        description:
          'Sculpted aluminum chassis paired with curved sapphire-coated glass, always-on LTPO AMOLED display, heart-rate and SpO2 optical tracking, Bluetooth calling, and up to 7 days of balanced endurance.',
        pricePkr: 14999,
        compareAtPricePkr: 18999,
        stock: 28,
        featured: true,
        bestSeller: true,
        rating: 4.9,
        reviewCount: 412,
        defaultColor: 'Obsidian Black',
        images: [IMG_WATCH_OBSIDIAN, IMG_WATCH_TITANIUM],
        variants: [
          {
            id: 'obsidian',
            colorName: 'Obsidian Black',
            colorHex: '#181C1A',
            image: IMG_WATCH_OBSIDIAN,
            stock: 16,
          },
          {
            id: 'titanium',
            colorName: 'Silver Titanium',
            colorHex: '#C5C9C4',
            image: IMG_WATCH_TITANIUM,
            stock: 12,
          },
        ],
        specs: [
          { label: 'Display', value: '1.96" AMOLED (1000 nits)' },
          { label: 'Battery Life', value: 'Up to 7 days typical' },
          { label: 'Water Resistance', value: 'IP68 Swim-Proof' },
          { label: 'Connectivity', value: 'Bluetooth 5.3 Calling' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-headphones-pro',
        slug: 'zyvora-headphones-pro',
        name: 'ZYVORA Studio ANC Headphones',
        category: 'headphones',
        description:
          'Engineered with 45mm bio-cellulose dynamic drivers, hybrid -42dB active noise cancellation, plush memory-protein ear cushions, dual-device pairing, and 52 hours of continuous wireless playback.',
        pricePkr: 11499,
        compareAtPricePkr: 14500,
        stock: 22,
        featured: true,
        bestSeller: true,
        rating: 4.8,
        reviewCount: 318,
        defaultColor: 'Obsidian Black',
        images: [IMG_HEADPHONES, IMG_EARBUDS],
        variants: [
          {
            id: 'matte-black',
            colorName: 'Obsidian Black',
            colorHex: '#171A19',
            image: IMG_HEADPHONES,
            stock: 14,
          },
          {
            id: 'gunmetal',
            colorName: 'Brushed Gunmetal',
            colorHex: '#4E5451',
            image: IMG_HEADPHONES,
            stock: 8,
          },
        ],
        specs: [
          { label: 'Drivers', value: '45mm Dynamic Acoustic' },
          { label: 'Noise Control', value: 'Hybrid ANC (-42dB)' },
          { label: 'Playtime', value: '52 Hours (USB-C Fast Charge)' },
          { label: 'Weight', value: '248g Balanced Fit' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-air-pods-pro',
        slug: 'zyvora-pulse-earbuds-pro',
        name: 'ZYVORA Pulse Earbuds Pro',
        category: 'earbuds',
        description:
          'Precision-tuned acoustic chamber delivering balanced bass and crisp studio treble. Features adaptive transparency, dual beamforming microphones for crystal-clear calls, and wireless case charging.',
        pricePkr: 6999,
        compareAtPricePkr: 9499,
        stock: 46,
        featured: true,
        bestSeller: true,
        rating: 4.8,
        reviewCount: 529,
        defaultColor: 'Pearl White',
        images: [IMG_EARBUDS, IMG_HEADPHONES],
        variants: [
          {
            id: 'pearl-white',
            colorName: 'Pearl White',
            colorHex: '#ECEEEB',
            image: IMG_EARBUDS,
            stock: 30,
          },
          {
            id: 'graphite',
            colorName: 'Graphite Slate',
            colorHex: '#353A38',
            image: IMG_EARBUDS,
            stock: 16,
          },
        ],
        specs: [
          { label: 'Audio Codec', value: 'AAC / SBC High-Bitrate' },
          { label: 'Case Battery', value: '36 Hours Combined' },
          { label: 'Microphones', value: '4-Mic ENC Call Clarity' },
          { label: 'Resistance', value: 'IPX5 Sweat Resistant' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-watch-apex-titanium',
        slug: 'zyvora-watch-apex-titanium',
        name: 'ZYVORA Apex Titanium Watch',
        category: 'smartwatches',
        description:
          'Refined brushed titanium bezel paired with a breathable sand-stone fluoroelastomer strap. Designed for executive minimalism with precision GPS workout logging and effortless notification management.',
        pricePkr: 16999,
        compareAtPricePkr: 21500,
        stock: 18,
        featured: true,
        bestSeller: true,
        rating: 4.9,
        reviewCount: 194,
        defaultColor: 'Silver Titanium',
        images: [IMG_WATCH_TITANIUM, IMG_WATCH_OBSIDIAN],
        variants: [
          {
            id: 'silver-titanium',
            colorName: 'Silver Titanium',
            colorHex: '#C5C9C4',
            image: IMG_WATCH_TITANIUM,
            stock: 11,
          },
          {
            id: 'obsidian-edition',
            colorName: 'Obsidian Black',
            colorHex: '#181C1A',
            image: IMG_WATCH_OBSIDIAN,
            stock: 7,
          },
        ],
        specs: [
          { label: 'Frame', value: 'Brushed Titanium Alloy' },
          { label: 'Sensors', value: 'HR / SpO2 / Sleep / Stress' },
          { label: 'Display', value: '1.92" Sapphire-Glass AMOLED' },
          { label: 'Strap Width', value: '22mm Quick-Release' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-magnetic-desk-dock',
        slug: 'zyvora-magnetic-power-station',
        name: 'ZYVORA Magnetic Charge Dock',
        category: 'accessories',
        description:
          'Weighted anodized aluminum magnetic stand combined with a compact 45W GaN USB-C fast charger block. Engineered to keep your nightstand or studio desk serene and cable-free.',
        pricePkr: 5499,
        compareAtPricePkr: 6999,
        stock: 34,
        featured: false,
        bestSeller: true,
        rating: 4.7,
        reviewCount: 146,
        defaultColor: 'Matte Charcoal',
        images: [IMG_CHARGER],
        variants: [
          {
            id: 'matte-charcoal',
            colorName: 'Matte Charcoal',
            colorHex: '#202422',
            image: IMG_CHARGER,
            stock: 34,
          },
        ],
        specs: [
          { label: 'Wireless Output', value: '15W MagSafe Compatible' },
          { label: 'Wall Adapter', value: '45W GaN USB-C PD' },
          { label: 'Build', value: 'CNC Anodized Aluminum' },
          { label: 'Protection', value: 'Over-Temp & Surge Guard' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-band-minimal',
        slug: 'zyvora-fit-band-emerald',
        name: 'ZYVORA Active Smart Band',
        category: 'smartwatches',
        description:
          'Featherlight everyday fitness companion with crisp emerald-accent watch faces, 120+ workout modes, automatic sleep staging, and 10-day battery endurance on a single magnetic charge.',
        pricePkr: 8499,
        compareAtPricePkr: 10999,
        stock: 31,
        featured: false,
        bestSeller: false,
        rating: 4.6,
        reviewCount: 287,
        defaultColor: 'Obsidian Black',
        images: [IMG_WATCH_OBSIDIAN, IMG_WATCH_TITANIUM],
        variants: [
          {
            id: 'emerald-black',
            colorName: 'Obsidian Black',
            colorHex: '#181C1A',
            image: IMG_WATCH_OBSIDIAN,
            stock: 19,
          },
          {
            id: 'stone-silver',
            colorName: 'Sand Silver',
            colorHex: '#D2D4CE',
            image: IMG_WATCH_TITANIUM,
            stock: 12,
          },
        ],
        specs: [
          { label: 'Weight', value: '32g Featherweight' },
          { label: 'Modes', value: '120+ Sport Profiles' },
          { label: 'Battery', value: '10 Days Endurance' },
          { label: 'Compatibility', value: 'iOS & Android' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-earbuds-studio-lite',
        slug: 'zyvora-air-earbuds-lite',
        name: 'ZYVORA Air Earbuds Lite',
        category: 'earbuds',
        description:
          'Compact pocket-ready wireless earbuds with instant hall-switch pairing, low-latency gaming mode, touch media controls, and all-day ergonomic comfort for calls and commutes.',
        pricePkr: 4499,
        compareAtPricePkr: 5999,
        stock: 52,
        featured: false,
        bestSeller: false,
        rating: 4.7,
        reviewCount: 203,
        defaultColor: 'Pearl White',
        images: [IMG_EARBUDS],
        variants: [
          {
            id: 'pearl',
            colorName: 'Pearl White',
            colorHex: '#F0F1EE',
            image: IMG_EARBUDS,
            stock: 52,
          },
        ],
        specs: [
          { label: 'Latency', value: '55ms Low-Latency Mode' },
          { label: 'Battery', value: '28 Hours Total' },
          { label: 'Charging', value: 'USB-C Fast Top-Up' },
          { label: 'Bluetooth', value: 'v5.3 Auto-Connect' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'zyv-gan-wall-kit',
        slug: 'zyvora-gan-65w-power-kit',
        name: 'ZYVORA 65W GaN Fast Charger Kit',
        category: 'accessories',
        description:
          'Ultra-compact gallium nitride dual-port charging bundle built for phones, earbuds, tablets, and slim laptops. Includes braided high-current cable and smart thermal distribution.',
        pricePkr: 3999,
        compareAtPricePkr: 4999,
        stock: 40,
        featured: false,
        bestSeller: false,
        rating: 4.8,
        reviewCount: 98,
        defaultColor: 'Obsidian Black',
        images: [IMG_CHARGER],
        variants: [
          {
            id: 'obsidian-kit',
            colorName: 'Obsidian Black',
            colorHex: '#1E2220',
            image: IMG_CHARGER,
            stock: 40,
          },
        ],
        specs: [
          { label: 'Output', value: '65W USB-C PD 3.0' },
          { label: 'Ports', value: 'Dual Fast-Charge Ports' },
          { label: 'Safety', value: 'Multi-Layer Thermal Guard' },
          { label: 'Warranty', value: '12 Months Official' },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ],
    customers: [],
    orders: [],
    supportMessages: [],
    newsletterSubscribers: [],
  };
}

let cachedDb: ZyvoraDatabase | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDb(): ZyvoraDatabase {
  if (cachedDb) {
    return cachedDb;
  }
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = createInitialSeed();
    writeDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ZyvoraDatabase>;
    if (!Array.isArray(parsed.products) || !Array.isArray(parsed.categories) || !parsed.settings) {
      throw new Error('Invalid database structure');
    }
    const migrated = migrateDatabaseInPlace(parsed);
    writeDb(migrated);
    return migrated;
  } catch (err) {
    console.error('Failed to read database, reinitializing seed:', err);
    const seeded = createInitialSeed();
    writeDb(seeded);
    return seeded;
  }
}

export function writeDb(next: ZyvoraDatabase): void {
  ensureDir();
  const tmpPath = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_FILE);
  cachedDb = next;
}

export function updateDb<T>(mutator: (db: ZyvoraDatabase) => T): T {
  const db = readDb();
  const result = mutator(db);
  writeDb(db);
  return result;
}
