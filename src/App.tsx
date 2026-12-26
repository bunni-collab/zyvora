import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreFooter, StoreHeader } from './components/StoreChrome';
import { CartDrawer } from './components/CartDrawer';
import { SupportWidget } from './components/SupportWidget';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { SupportPage } from './pages/SupportPage';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { api } from './lib/api';
import type { CartItem, Category, Order, Product, PublicStoreConfig } from './types';

const DEFAULT_CONFIG: PublicStoreConfig = {
  brandName: 'ZYVORA',
  logoUrl: '',
  whatsappNumber: '923001234567',
  supportEmail: 'support@zyvora.pk',
  freeShippingThresholdPkr: 5000,
  shippingFeePkr: 250,
  announcementEnabled: true,
  announcementText: 'Free Shipping Across Pakistan on Orders Above PKR 5,000',
  announcementSecondary: 'Order Today, Fast Dispatch Nationwide',
  cityLabel: 'Lahore & Nationwide Pakistan',
  aboutHeadline: 'Elevated essentials crafted for modern living.',
  aboutDescription:
    'ZYVORA curates dependable, design-forward products across custom categories — delivered to your doorstep with Cash on Delivery and responsive support.',
  socialLinks: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    tiktok: 'https://tiktok.com',
    youtube: 'https://youtube.com',
  },
  heroBanners: [],
  promoBanner: {
    enabled: true,
    kicker: 'Limited Time Offer',
    headlineWhite: 'Up to',
    headlineOrange: '40% Off',
    description: 'Signature collections & seasonal best sellers across Pakistan.',
    image: '/src/assets/images/zyvora_charger_dock_1798256661200.jpg',
    buttonLabel: 'Grab the Deal',
    buttonLink: '/deals',
    sideTag: 'More Style, Better Value',
  },
  homepageSections: [],
  emailConfigured: false,
};

interface ToastState {
  text: string;
  tone: 'success' | 'error';
}

export default function App() {
  const [locationUrl, setLocationUrl] = useState(
    () => `${window.location.pathname}${window.location.search}`,
  );
  const [config, setConfig] = useState<PublicStoreConfig>(DEFAULT_CONFIG);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const loadCatalog = useCallback(async () => {
    try {
      const [cfgRes, catRes, prodRes] = await Promise.all([
        api.getConfig(),
        api.getCategories(),
        api.getProducts(),
      ]);
      setConfig(cfgRes);
      setCategories(catRes.categories);
      setProducts(prodRes.products);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load storefront catalog.', 'error');
    } finally {
      setLoadingCatalog(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Sync browser navigation
  useEffect(() => {
    const syncUrl = () => {
      const full = `${window.location.pathname}${window.location.search}`;
      setLocationUrl(full);
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category');
      const s = params.get('sort');
      const q = params.get('q');
      if (cat) setSelectedCategory(cat);
      if (s) setSortBy(s);
      if (q !== null) setSearchQuery(q);
    };
    syncUrl();
    window.addEventListener('popstate', syncUrl);
    return () => window.removeEventListener('popstate', syncUrl);
  }, []);

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setLocationUrl(path);
    const [pathname, search = ''] = path.split('?');
    const params = new URLSearchParams(search);
    if (pathname === '/shop') {
      setSelectedCategory(params.get('category') || 'all');
      if (params.get('sort')) setSortBy(params.get('sort')!);
      if (params.get('q') !== null) setSearchQuery(params.get('q') || '');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, colorName: string, colorHex: string, image: string, qty: number) => {
      const variant = product.variants.find((v) => v.colorName === colorName);
      const maxStock = variant ? Math.min(variant.stock, product.stock) : product.stock;
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.selectedColor === colorName,
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(maxStock || 50, next[idx].quantity + qty),
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            productName: product.name,
            selectedColor: colorName,
            colorHex,
            unitPricePkr: product.pricePkr,
            compareAtPricePkr: product.compareAtPricePkr,
            image,
            quantity: qty,
            maxStock,
          },
        ];
      });
      setCartOpen(true);
      notify(`Added ${product.name} (${colorName}) to cart.`);
    },
    [notify],
  );

  const handleBuyNow = useCallback(
    (product: Product, colorName: string, colorHex: string, image: string, qty: number) => {
      const variant = product.variants.find((v) => v.colorName === colorName);
      const maxStock = variant ? Math.min(variant.stock, product.stock) : product.stock;
      setCart([
        {
          productId: product.id,
          slug: product.slug,
          productName: product.name,
          selectedColor: colorName,
          colorHex,
          unitPricePkr: product.pricePkr,
          compareAtPricePkr: product.compareAtPricePkr,
          image,
          quantity: qty,
          maxStock,
        },
      ]);
      navigate('/checkout');
    },
    [navigate],
  );

  const handleUpdateQuantity = useCallback((productId: string, color: string, quantity: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.selectedColor === color
          ? { ...item, quantity }
          : item,
      ),
    );
  }, []);

  const handleRemoveItem = useCallback((productId: string, color: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.selectedColor === color)),
    );
  }, []);

  const handleToggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  }, []);

  const handleOrderPlaced = useCallback(
    (order: Order) => {
      setRecentOrder(order);
      setCart([]);
      void loadCatalog();
      notify(`Order ${order.trackingNumber} confirmed!`);
      navigate(`/order/${encodeURIComponent(order.trackingNumber)}`);
    },
    [loadCatalog, navigate, notify],
  );

  const pathname = locationUrl.split('?')[0];
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  let pageView = (
    <HomePage
      categories={categories}
      products={products}
      config={config}
      loading={loadingCatalog}
      wishlist={wishlist}
      onToggleWishlist={handleToggleWishlist}
      onNavigate={navigate}
      onAddToCart={handleAddToCart}
      onBuyNow={handleBuyNow}
    />
  );

  if (isAdminRoute) {
    pageView = (
      <AdminPage
        onNavigate={navigate}
        onCatalogMutated={loadCatalog}
        onNotify={notify}
      />
    );
  } else if (pathname === '/shop' || pathname === '/deals') {
    pageView = (
      <ShopPage
        products={products}
        categories={categories}
        loading={loadingCatalog}
        dealsOnly={pathname === '/deals'}
        searchQuery={searchQuery}
        selectedCategory={selectedCategory}
        sortBy={sortBy}
        wishlist={wishlist}
        onSearchChange={setSearchQuery}
        onCategoryChange={setSelectedCategory}
        onSortChange={setSortBy}
        onToggleWishlist={handleToggleWishlist}
        onNavigate={navigate}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />
    );
  } else if (pathname === '/about') {
    pageView = <AboutPage config={config} onNavigate={navigate} />;
  } else if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.replace('/product/', ''));
    const product = products.find((p) => p.slug === slug || p.id === slug);
    pageView = (
      <ProductDetailPage
        product={product}
        allProducts={products}
        config={config}
        wishlist={wishlist}
        onToggleWishlist={handleToggleWishlist}
        onNavigate={navigate}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />
    );
  } else if (pathname === '/cart') {
    pageView = (
      <CartPage
        items={cart}
        config={config}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onNavigate={navigate}
      />
    );
  } else if (pathname === '/checkout') {
    pageView = (
      <CheckoutPage
        items={cart}
        config={config}
        onNavigate={navigate}
        onOrderPlaced={handleOrderPlaced}
      />
    );
  } else if (pathname === '/track' || pathname.startsWith('/order/')) {
    const initialTracking = pathname.startsWith('/order/')
      ? decodeURIComponent(pathname.replace('/order/', ''))
      : '';
    pageView = (
      <TrackOrderPage
        recentOrder={recentOrder}
        initialTracking={initialTracking}
        onNavigate={navigate}
      />
    );
  } else if (pathname === '/support') {
    pageView = <SupportPage config={config} />;
  }

  return (
    <ErrorBoundary>
      {isAdminRoute ? (
        pageView
      ) : (
        <div className="min-h-screen flex flex-col bg-white text-[#0B0E14]">
          <StoreHeader
            currentPath={pathname}
            config={config}
            categories={categories}
            cartCount={cartCount}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearchSubmit={(q) => navigate(`/shop?q=${encodeURIComponent(q)}`)}
            onNavigate={navigate}
            onOpenCart={() => setCartOpen(true)}
          />
          <div className="flex-1">{pageView}</div>
          <StoreFooter config={config} categories={categories} onNavigate={navigate} />
          <CartDrawer
            open={cartOpen}
            items={cart}
            config={config}
            onClose={() => setCartOpen(false)}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onNavigate={navigate}
          />
          <SupportWidget config={config} onNavigate={navigate} />
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-full shadow-lg text-sm font-medium inline-flex items-center gap-2 animate-fade-up ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white'
              : 'bg-[#0B0E14] text-white ring-1 ring-[#FF7919]/40'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-200 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#FF7919] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </ErrorBoundary>
  );
}
