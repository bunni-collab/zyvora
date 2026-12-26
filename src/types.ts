export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Unpaid' | 'Paid' | 'Refunded';

export type SupportStatus = 'New' | 'In Progress' | 'Resolved';

export interface ProductVariant {
  id: string;
  colorName: string;
  colorHex: string;
  image: string;
  stock: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  pricePkr: number;
  compareAtPricePkr?: number | null;
  stock: number;
  featured: boolean;
  bestSeller: boolean;
  rating: number;
  reviewCount: number;
  defaultColor: string;
  images: string[];
  variants: ProductVariant[];
  specs: ProductSpec[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  image: string;
  description: string;
  sortOrder: number;
  enabled: boolean;
  productCount?: number;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  totalOrders: number;
  totalSpentPkr: number;
  lastOrderAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  selectedColor: string;
  unitPricePkr: number;
  quantity: number;
  lineTotalPkr: number;
  image: string;
}

export interface Order {
  id: string;
  trackingNumber: string;
  customerId: string;
  customerName: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: 'COD';
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotalPkr: number;
  shippingPkr: number;
  totalPkr: number;
  ownerEmailStatus: 'sent' | 'queued_no_smtp' | 'failed';
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  name: string;
  phone: string;
  message: string;
  status: SupportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface HeroBannerSlide {
  id: string;
  kicker: string;
  headlineWhite: string;
  headlineOrange: string;
  description: string;
  image: string;
  primaryCtaLabel: string;
  primaryCtaLink: string;
  secondaryCtaLabel: string;
  secondaryCtaLink: string;
  sideTag: string;
  enabled: boolean;
}

export interface PromoBannerConfig {
  enabled: boolean;
  kicker: string;
  headlineWhite: string;
  headlineOrange: string;
  description: string;
  image: string;
  buttonLabel: string;
  buttonLink: string;
  sideTag: string;
}

export type HomepageSectionId =
  | 'top_picks'
  | 'best_sellers'
  | 'new_arrivals'
  | 'featured'
  | 'special_deals';

export interface HomepageSectionConfig {
  id: HomepageSectionId;
  title: string;
  subtitle: string;
  enabled: boolean;
  sortOrder: number;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  tiktok: string;
  youtube: string;
}

export interface StoreSettings {
  brandName: string;
  logoUrl?: string;
  whatsappNumber: string;
  ownerEmail: string;
  supportEmail: string;
  freeShippingThresholdPkr: number;
  shippingFeePkr: number;
  announcementEnabled?: boolean;
  announcementText: string;
  announcementSecondary?: string;
  cityLabel: string;
  aboutHeadline?: string;
  aboutDescription?: string;
  socialLinks?: SocialLinks;
  heroBanners?: HeroBannerSlide[];
  promoBanner?: PromoBannerConfig;
  homepageSections?: HomepageSectionConfig[];
  updatedAt: string;
}

export interface PublicStoreConfig {
  brandName: string;
  logoUrl: string;
  whatsappNumber: string;
  supportEmail: string;
  freeShippingThresholdPkr: number;
  shippingFeePkr: number;
  announcementEnabled: boolean;
  announcementText: string;
  announcementSecondary: string;
  cityLabel: string;
  aboutHeadline: string;
  aboutDescription: string;
  socialLinks: SocialLinks;
  heroBanners: HeroBannerSlide[];
  promoBanner: PromoBannerConfig;
  homepageSections: HomepageSectionConfig[];
  emailConfigured: boolean;
}

export interface CartItem {
  productId: string;
  slug: string;
  productName: string;
  selectedColor: string;
  colorHex: string;
  unitPricePkr: number;
  compareAtPricePkr?: number | null;
  image: string;
  quantity: number;
  maxStock: number;
}

export interface AdminStats {
  totalCustomers: number;
  totalCategories: number;
  totalProducts: number;
  totalOrders: number;
  totalSalesPkr: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  lowStockProducts: number;
  newSupportMessages: number;
  newsletterCount: number;
  latestOrderId: string | null;
  latestOrderTracking: string | null;
}

export const ORDER_STATUS_LIST: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const PAYMENT_STATUS_LIST: PaymentStatus[] = ['Unpaid', 'Paid', 'Refunded'];

export const SUPPORT_STATUS_LIST: SupportStatus[] = [
  'New',
  'In Progress',
  'Resolved',
];
