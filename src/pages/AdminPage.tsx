import { ChangeEvent, FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bell,
  Box,
  Check,
  Download,
  ExternalLink,
  Eye,
  FolderKanban,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Palette,
  Pencil,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { CategoryManager } from '../components/admin/CategoryManager';
import { CustomerManager } from '../components/admin/CustomerManager';
import { OrderInvoiceModal } from '../components/admin/OrderInvoiceModal';
import { WebsiteCustomizer } from '../components/admin/WebsiteCustomizer';
import { api } from '../lib/api';
import { buildWhatsAppUrl, formatDateTime, formatPkr, formatShortDate } from '../lib/format';
import {
  ORDER_STATUS_LIST,
  SUPPORT_STATUS_LIST,
  type AdminStats,
  type Category,
  type CustomerRecord,
  type Order,
  type OrderStatus,
  type PaymentStatus,
  type Product,
  type ProductVariant,
  type StoreSettings,
  type SupportMessage,
  type SupportStatus,
} from '../types';

type AdminTab =
  | 'overview'
  | 'customization'
  | 'categories'
  | 'products'
  | 'orders'
  | 'customers'
  | 'support'
  | 'settings';

interface AdminPageProps {
  onNavigate: (path: string) => void;
  onCatalogMutated: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const DEFAULT_EMPTY_PRODUCT = (
  categoryId: string,
): Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'> => ({
  name: '',
  category: categoryId,
  description: '',
  pricePkr: 9999,
  compareAtPricePkr: 12999,
  stock: 15,
  featured: false,
  bestSeller: false,
  rating: 4.8,
  reviewCount: 0,
  defaultColor: 'Obsidian Black',
  images: ['/src/assets/images/zyvora_watch_obsidian_1798256659298.jpg'],
  variants: [
    {
      id: 'obsidian',
      colorName: 'Obsidian Black',
      colorHex: '#181C1A',
      image: '/src/assets/images/zyvora_watch_obsidian_1798256659298.jpg',
      stock: 15,
    },
  ],
  specs: [{ label: 'Warranty', value: '12 Months Official' }],
});

export function AdminPage({ onNavigate, onCatalogMutated, onNotify }: AdminPageProps) {
  // Keep admin session token strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<string>('');
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [usernameHint, setUsernameHint] = useState('ehsanali');

  // Login / First-run Setup form
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  // Live new-order notification tracking
  const knownLatestOrderRef = useRef<string | null>(null);
  const [newOrderBanner, setNewOrderBanner] = useState<string | null>(null);
  const [unseenOrderCount, setUnseenOrderCount] = useState(0);

  // Order filters & detail modal
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [orderDateFrom, setOrderDateFrom] = useState('');
  const [orderDateTo, setOrderDateTo] = useState('');
  const [exportingOrders, setExportingOrders] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Product modal editor
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>>(
    DEFAULT_EMPTY_PRODUCT(''),
  );
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    api
      .adminStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setUsernameHint(res.usernameHint);
        setLoginUsername(res.needsSetup ? res.usernameHint : '');
      })
      .catch(() => {
        setAuthError('Unable to reach authentication server.');
      })
      .finally(() => setCheckingStatus(false));
  }, []);

  const loadDashboard = useCallback(
    async (activeToken: string, silent = false) => {
      if (!silent) setLoadingData(true);
      try {
        const [statsRes, prodRes, catRes, ordRes, custRes, supRes, setRes] = await Promise.all([
          api.adminStats(activeToken),
          api.getProducts(),
          api.adminCategories(activeToken),
          api.adminOrders(activeToken),
          api.adminCustomers(activeToken),
          api.adminSupport(activeToken),
          api.adminSettings(activeToken),
        ]);
        setStats(statsRes.stats);
        setProducts(prodRes.products);
        setCategories(catRes.categories);
        setOrders(ordRes.orders);
        setCustomers(custRes.customers);
        setSupportMessages(supRes.messages);
        setSettings(setRes.settings);
        setEmailConfigured(setRes.emailConfigured);
        if (knownLatestOrderRef.current === null) {
          knownLatestOrderRef.current = statsRes.stats.latestOrderId;
        }
      } catch (err) {
        if (!silent) {
          onNotify(err instanceof Error ? err.message : 'Failed to load dashboard data.', 'error');
        }
      } finally {
        if (!silent) setLoadingData(false);
      }
    },
    [onNotify],
  );

  useEffect(() => {
    if (token) {
      knownLatestOrderRef.current = null;
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  // Live polling for newly arrived customer orders
  useEffect(() => {
    if (!token) return;
    const interval = window.setInterval(async () => {
      try {
        const { stats: latest } = await api.adminStats(token);
        if (
          knownLatestOrderRef.current !== null &&
          latest.latestOrderId &&
          latest.latestOrderId !== knownLatestOrderRef.current
        ) {
          knownLatestOrderRef.current = latest.latestOrderId;
          setUnseenOrderCount((c) => c + 1);
          setNewOrderBanner(`New order received: ${latest.latestOrderTracking}`);
          onNotify(`New order arrived (${latest.latestOrderTracking})!`, 'success');
          await loadDashboard(token, true);
        } else {
          setStats(latest);
        }
      } catch {
        // Silent background check
      }
    }, 12000);
    return () => window.clearInterval(interval);
  }, [token, loadDashboard, onNotify]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (needsSetup && loginPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = needsSetup
        ? await api.adminClaim(loginUsername, loginPassword)
        : await api.adminLogin(loginUsername, loginPassword);
      setToken(res.token);
      setAdminUser(res.admin.username);
      setNeedsSetup(false);
      setLoginPassword('');
      setConfirmPassword('');
      onNotify(`Welcome back, ${res.admin.username}.`, 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await api.adminLogout(token);
      } catch {
        // Ignore network errors on logout
      }
    }
    setToken(null);
    setAdminUser('');
    setSelectedOrder(null);
    setNewOrderBanner(null);
    setUnseenOrderCount(0);
    onNotify('Signed out securely.', 'success');
  };

  const openCreateProduct = () => {
    if (categories.length === 0) {
      onNotify('Create a category first before adding products.', 'error');
      setTab('categories');
      return;
    }
    setEditingProductId(null);
    setProductForm(DEFAULT_EMPTY_PRODUCT(categories[0].id));
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setProductForm({
      name: product.name,
      category: product.category,
      description: product.description,
      pricePkr: product.pricePkr,
      compareAtPricePkr: product.compareAtPricePkr ?? null,
      stock: product.stock,
      featured: product.featured,
      bestSeller: product.bestSeller,
      rating: product.rating,
      reviewCount: product.reviewCount,
      defaultColor: product.defaultColor,
      images: product.images.length > 0 ? [...product.images] : [''],
      variants: product.variants.map((v) => ({ ...v })),
      specs: product.specs.map((s) => ({ ...s })),
    });
    setProductModalOpen(true);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>, variantIndex?: number) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    if (file.size > 4 * 1024 * 1024) {
      onNotify('Image must be smaller than 4 MB.', 'error');
      return;
    }
    setUploadingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const res = await api.adminUploadImage(token, dataUrl);
      if (variantIndex !== undefined) {
        setProductForm((prev) => {
          const nextVariants = [...prev.variants];
          nextVariants[variantIndex] = { ...nextVariants[variantIndex], image: res.url };
          const nextImages = prev.images.includes(res.url) ? prev.images : [...prev.images, res.url];
          return { ...prev, variants: nextVariants, images: nextImages };
        });
      } else {
        setProductForm((prev) => ({
          ...prev,
          images: [...prev.images.filter(Boolean), res.url],
        }));
      }
      onNotify('Image uploaded successfully.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingProduct(true);
    try {
      const cleanedImages = Array.from(
        new Set([
          ...productForm.images.filter(Boolean),
          ...productForm.variants.map((v) => v.image).filter(Boolean),
        ]),
      );
      if (cleanedImages.length === 0) {
        throw new Error('Please include at least one product image.');
      }
      const totalVariantStock = productForm.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
      const payload = {
        ...productForm,
        pricePkr: Number(productForm.pricePkr),
        compareAtPricePkr: productForm.compareAtPricePkr ? Number(productForm.compareAtPricePkr) : null,
        stock: Math.max(Number(productForm.stock) || 0, totalVariantStock),
        defaultColor: productForm.variants[0]?.colorName || productForm.defaultColor || 'Default',
        images: cleanedImages,
        specs: productForm.specs.filter((s) => s.label.trim() && s.value.trim()),
      };
      if (editingProductId) {
        await api.adminUpdateProduct(token, editingProductId, payload);
        onNotify('Product updated and synced with storefront.', 'success');
      } else {
        await api.adminCreateProduct(token, payload);
        onNotify('Product added to ZYVORA catalog.', 'success');
      }
      setProductModalOpen(false);
      await loadDashboard(token);
      onCatalogMutated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!token) return;
    try {
      await api.adminDeleteProduct(token, product.id);
      onNotify(`Deleted "${product.name}".`, 'success');
      await loadDashboard(token);
      onCatalogMutated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete product.', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!token) return;
    try {
      const res = await api.adminUpdateOrderStatus(token, orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(res.order);
      await loadDashboard(token, true);
      onCatalogMutated();
      onNotify(`Order updated to ${status}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const handleUpdatePaymentStatus = async (orderId: string, paymentStatus: PaymentStatus) => {
    if (!token) return;
    try {
      const res = await api.adminUpdatePaymentStatus(token, orderId, paymentStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      if (selectedOrder?.id === orderId) setSelectedOrder(res.order);
      onNotify(`Payment status set to ${paymentStatus}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update payment status.', 'error');
    }
  };

  const handleExportOrders = async () => {
    if (!token) return;
    setExportingOrders(true);
    try {
      await api.adminExportOrdersCsv(token);
      onNotify('Orders CSV exported.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Export failed.', 'error');
    } finally {
      setExportingOrders(false);
    }
  };

  const handleUpdateSupportStatus = async (id: string, status: SupportStatus) => {
    if (!token) return;
    try {
      const res = await api.adminUpdateSupport(token, id, status);
      setSupportMessages((prev) => prev.map((m) => (m.id === id ? res.message : m)));
      const statsRes = await api.adminStats(token);
      setStats(statsRes.stats);
      onNotify(`Support request marked ${status}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update request.', 'error');
    }
  };

  const handleDeleteSupport = async (id: string) => {
    if (!token) return;
    try {
      await api.adminDeleteSupport(token, id);
      setSupportMessages((prev) => prev.filter((m) => m.id !== id));
      onNotify('Support message deleted.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete message.', 'error');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    setSavingSettings(true);
    try {
      const res = await api.adminUpdateSettings(token, {
        ...settings,
        freeShippingThresholdPkr: Number(settings.freeShippingThresholdPkr),
        shippingFeePkr: Number(settings.shippingFeePkr),
      });
      setSettings(res.settings);
      onCatalogMutated();
      onNotify('Store settings saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

  const filteredOrders = orders.filter((order) => {
    if (orderStatusFilter !== 'All' && order.status !== orderStatusFilter) return false;
    const orderDay = order.createdAt.slice(0, 10);
    if (orderDateFrom && orderDay < orderDateFrom) return false;
    if (orderDateTo && orderDay > orderDateTo) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      order.id.toLowerCase().includes(q) ||
      order.trackingNumber.toLowerCase().includes(q) ||
      order.customerId.toLowerCase().includes(q) ||
      order.customerName.toLowerCase().includes(q) ||
      (order.email || '').toLowerCase().includes(q) ||
      order.phone.toLowerCase().includes(q) ||
      order.city.toLowerCase().includes(q)
    );
  });

  const lowStockList = products.filter((p) => p.stock <= 5);

  const applyDatePreset = (preset: 'all' | 'today' | '7d' | '30d') => {
    if (preset === 'all') {
      setOrderDateFrom('');
      setOrderDateTo('');
      return;
    }
    const now = new Date();
    const to = now.toISOString().slice(0, 10);
    const fromDate = new Date(now);
    if (preset === '7d') fromDate.setDate(now.getDate() - 6);
    if (preset === '30d') fromDate.setDate(now.getDate() - 29);
    setOrderDateFrom(fromDate.toISOString().slice(0, 10));
    setOrderDateTo(to);
  };

  // --- Unauthenticated Admin Login / One-Time Setup Gate ---
  if (!token) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#E6E8EE] rounded-3xl p-8 sm:p-10 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <BrandMark />
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5B6472]">
              <Lock className="w-3.5 h-3.5 text-[#FF7919]" />
              Admin
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#0B0E14]">
              {needsSetup ? 'Set Admin Password' : 'Admin Sign In'}
            </h1>
            <p className="text-sm text-[#5B6472]">
              {needsSetup
                ? `Create the initial encrypted password for "${usernameHint}". You can also override it anytime via ADMIN_PASSWORD.`
                : 'Sign in with your administrator username and password to manage ZYVORA.'}
            </p>
          </div>

          {checkingStatus ? (
            <div className="py-6 text-center text-sm text-[#5B6472]">Checking security status...</div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-user" className="text-xs font-semibold text-[#0B0E14]">
                  Username
                </label>
                <input
                  id="admin-user"
                  type="text"
                  required
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="admin-pass" className="text-xs font-semibold text-[#0B0E14]">
                  {needsSetup ? 'New Password (min 8 characters)' : 'Password'}
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  minLength={needsSetup ? 8 : 1}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
                />
              </div>

              {needsSetup && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-pass-confirm" className="text-xs font-semibold text-[#0B0E14]">
                    Confirm Password
                  </label>
                  <input
                    id="admin-pass-confirm"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E6E8EE] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF7919]/20 focus:border-[#FF7919]"
                  />
                </div>
              )}

              {authError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : needsSetup
                  ? 'Save Password & Enter Dashboard'
                  : 'Sign In'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#5B6472] hover:text-[#0B0E14] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to ZYVORA Storefront</span>
          </button>
        </div>
      </div>
    );
  }

  // --- Authenticated Admin Dashboard ---
  const navItems: { id: AdminTab; label: string; icon: typeof BarChart3; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'customization', label: 'Website Design', icon: Palette },
    { id: 'categories', label: 'Categories', icon: FolderKanban, badge: stats?.totalCategories },
    { id: 'products', label: 'Products', icon: Box, badge: stats?.totalProducts },
    {
      id: 'orders',
      label: 'Orders',
      icon: ShoppingBag,
      badge: unseenOrderCount > 0 ? unseenOrderCount : stats?.pendingOrders,
    },
    { id: 'customers', label: 'Customers', icon: Users, badge: stats?.totalCustomers },
    { id: 'support', label: 'Support', icon: MessageSquare, badge: stats?.newSupportMessages },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="zyvora-no-print lg:w-64 bg-[#0B0E14] text-white flex flex-col shrink-0">
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between lg:block">
          <BrandMark light logoUrl={settings?.logoUrl} />
          <p className="text-[11px] text-[#9DB0A5] lg:mt-2">Signed in as {adminUser}</p>
        </div>

        <nav className="flex lg:flex-col gap-1 p-3 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'orders') {
                    setUnseenOrderCount(0);
                    setNewOrderBanner(null);
                  }
                }}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF7919] text-white'
                    : 'text-[#C6CDD9] hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                      item.id === 'orders' && unseenOrderCount > 0
                        ? 'bg-amber-400 text-[#0B0E14]'
                        : 'bg-white/15'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-3 border-t border-white/10 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex-1 lg:w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#C6CDD9] hover:bg-white/5 hover:text-white cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Store</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex-1 lg:w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-red-300 hover:bg-red-500/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 space-y-6 max-w-6xl min-w-0">
        {newOrderBanner && (
          <div className="zyvora-no-print rounded-2xl bg-[#FF7919] text-white px-5 py-3.5 flex items-center justify-between gap-4 shadow-sm animate-fade-up">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <Bell className="w-4 h-4 shrink-0" />
              <span>{newOrderBanner}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTab('orders');
                  setUnseenOrderCount(0);
                  setNewOrderBanner(null);
                }}
                className="px-3 py-1 rounded-lg bg-white text-[#FF7919] text-xs font-bold cursor-pointer"
              >
                View Order
              </button>
              <button
                type="button"
                onClick={() => setNewOrderBanner(null)}
                aria-label="Dismiss notification"
                className="p-1 hover:bg-white/10 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="zyvora-no-print flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B0E14] capitalize">
              {tab}
            </h1>
            <p className="text-xs text-[#5B6472] mt-0.5">
              Real-time database management synced with the live ZYVORA storefront.
            </p>
          </div>
          {tab === 'products' && (
            <button
              type="button"
              onClick={openCreateProduct}
              className="px-5 py-2.5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          )}
        </div>

        {loadingData && !stats && (
          <div className="py-16 text-center text-sm text-[#5B6472]">Loading dashboard...</div>
        )}

        {/* OVERVIEW */}
        {tab === 'overview' && stats && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Total Revenue</p>
                <p className="font-display text-2xl font-bold text-[#FF7919] tabular-nums">
                  {formatPkr(stats.totalSalesPkr)}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Total Customers</p>
                <p className="font-display text-2xl font-bold text-[#0B0E14] tabular-nums">
                  {stats.totalCustomers}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Total Categories</p>
                <p className="font-display text-2xl font-bold text-[#0B0E14] tabular-nums">
                  {stats.totalCategories}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Total Products</p>
                <p className="font-display text-2xl font-bold text-[#0B0E14] tabular-nums">
                  {stats.totalProducts}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Total Orders</p>
                <p className="font-display text-2xl font-bold text-[#0B0E14] tabular-nums">
                  {stats.totalOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Pending Orders</p>
                <p className="font-display text-2xl font-bold text-amber-700 tabular-nums">
                  {stats.pendingOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Delivered Orders</p>
                <p className="font-display text-2xl font-bold text-[#FF7919] tabular-nums">
                  {stats.deliveredOrders}
                </p>
              </div>
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-5 space-y-1">
                <p className="text-xs text-[#5B6472]">Cancelled Orders</p>
                <p className="font-display text-2xl font-bold text-red-700 tabular-nums">
                  {stats.cancelledOrders}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Recent Orders */}
              <div className="lg:col-span-8 bg-white border border-[#E6E8EE] rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E6E8EE] flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#0B0E14]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-[#FF7919] hover:underline cursor-pointer"
                  >
                    View all orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="p-8 text-sm text-[#5B6472] text-center">
                    No orders yet. Customer COD orders will appear here automatically.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F5F6F8] text-left text-xs text-[#5B6472]">
                        <tr>
                          <th className="px-5 py-3 font-medium">Order</th>
                          <th className="px-5 py-3 font-medium">Customer</th>
                          <th className="px-5 py-3 font-medium">Status</th>
                          <th className="px-5 py-3 font-medium text-right">Total</th>
                          <th className="px-5 py-3 font-medium text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6E8EE]">
                        {orders.slice(0, 6).map((o) => (
                          <tr key={o.id} className="hover:bg-[#FAFBFA]">
                            <td className="px-5 py-3">
                              <span className="font-mono text-xs font-semibold block tabular-nums">
                                {o.trackingNumber}
                              </span>
                              <span className="text-[11px] text-[#7E8983]">
                                {formatShortDate(o.createdAt)}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <p className="font-medium text-[#0B0E14]">{o.customerName}</p>
                              <p className="text-xs text-[#5B6472]">{o.city}</p>
                            </td>
                            <td className="px-5 py-3 text-xs font-semibold text-[#FF7919]">{o.status}</td>
                            <td className="px-5 py-3 text-right font-semibold tabular-nums">
                              {formatPkr(o.totalPkr)}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(o)}
                                className="text-xs font-semibold text-[#FF7919] hover:underline cursor-pointer"
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Low Stock Products */}
              <div className="lg:col-span-4 bg-white border border-[#E6E8EE] rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E6E8EE] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <h2 className="font-display text-base font-bold text-[#0B0E14]">
                    Low Stock ({lowStockList.length})
                  </h2>
                </div>
                {lowStockList.length === 0 ? (
                  <p className="p-6 text-sm text-[#5B6472] text-center">
                    All products are well stocked (above 5 units).
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E6E8EE]">
                    {lowStockList.map((p) => (
                      <li key={p.id} className="px-5 py-3 flex items-center gap-3">
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="w-10 h-10 rounded-lg bg-[#F5F6F8] object-cover border border-[#E6E8EE] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-[#0B0E14] truncate">{p.name}</p>
                          <p className="text-xs text-red-600 font-medium tabular-nums">
                            {p.stock} left in stock
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="text-xs font-semibold text-[#FF7919] hover:underline cursor-pointer shrink-0"
                        >
                          Restock
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CATEGORIES */}
        {tab === 'categories' && (
          <CategoryManager
            token={token}
            categories={categories}
            onRefresh={() => loadDashboard(token, true)}
            onCatalogMutated={onCatalogMutated}
            onNotify={onNotify}
          />
        )}

        {/* PRODUCTS */}
        {tab === 'products' && (
          <div className="bg-white border border-[#E6E8EE] rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#F5F6F8] text-left text-xs text-[#5B6472]">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Product</th>
                    <th className="px-5 py-3.5 font-medium">Category</th>
                    <th className="px-5 py-3.5 font-medium">Price (PKR)</th>
                    <th className="px-5 py-3.5 font-medium">Stock</th>
                    <th className="px-5 py-3.5 font-medium">Colors</th>
                    <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E8EE]">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAFBFA]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg bg-[#F5F6F8] object-cover border border-[#E6E8EE] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B0E14] truncate max-w-[200px]">
                              {p.name}
                            </p>
                            <p className="text-xs text-[#5B6472]">
                              {p.bestSeller ? 'Best Seller' : p.featured ? 'Featured' : 'Standard'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#5B6472]">
                        {categoryNameById.get(p.category) || p.category}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">
                        <span className="font-semibold text-[#0B0E14]">{formatPkr(p.pricePkr)}</span>
                        {p.compareAtPricePkr && p.compareAtPricePkr > p.pricePkr && (
                          <span className="block text-xs text-[#89948E] line-through">
                            {formatPkr(p.compareAtPricePkr)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums font-medium">
                        <span className={p.stock <= 5 ? 'text-red-600' : 'text-[#0B0E14]'}>
                          {p.stock}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          {p.variants.map((v) => (
                            <span
                              key={v.id}
                              title={v.colorName}
                              className="w-4 h-4 rounded-full border border-black/15"
                              style={{ backgroundColor: v.colorHex }}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="p-2 text-[#5B6472] hover:text-[#FF7919] cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          aria-label={`Delete ${p.name}`}
                          className="p-2 text-[#5B6472] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E6E8EE] rounded-2xl p-4 space-y-3">
              <div className="flex flex-col lg:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#7E8983] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search customer name, phone, email, Order ID, or tracking number..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#F5F6F8] border border-transparent focus:bg-white focus:border-[#FF7919] text-sm focus:outline-none"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#E6E8EE] text-sm"
                >
                  <option value="All">All Statuses</option>
                  {ORDER_STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={exportingOrders || orders.length === 0}
                  onClick={handleExportOrders}
                  className="px-4 py-2 rounded-xl border border-[#E6E8EE] bg-white hover:bg-[#F5F6F8] disabled:opacity-50 text-xs font-semibold text-[#0B0E14] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#FF7919]" />
                  <span>{exportingOrders ? 'Exporting...' : 'Export Orders CSV'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="text-[#5B6472] font-medium">Date filter:</span>
                {(['all', 'today', '7d', '30d'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyDatePreset(preset)}
                    className="px-2.5 py-1 rounded-lg bg-[#F5F6F8] hover:bg-[#E5EBE7] text-[#0B0E14] font-medium cursor-pointer"
                  >
                    {preset === 'all'
                      ? 'All Time'
                      : preset === 'today'
                      ? 'Today'
                      : preset === '7d'
                      ? 'Last 7 Days'
                      : 'Last 30 Days'}
                  </button>
                ))}
                <input
                  type="date"
                  value={orderDateFrom}
                  onChange={(e) => setOrderDateFrom(e.target.value)}
                  aria-label="Filter orders from date"
                  className="px-2.5 py-1 rounded-lg border border-[#E6E8EE] bg-white text-xs"
                />
                <span className="text-[#7E8983]">to</span>
                <input
                  type="date"
                  value={orderDateTo}
                  onChange={(e) => setOrderDateTo(e.target.value)}
                  aria-label="Filter orders to date"
                  className="px-2.5 py-1 rounded-lg border border-[#E6E8EE] bg-white text-xs"
                />
              </div>
            </div>

            <div className="bg-white border border-[#E6E8EE] rounded-2xl overflow-hidden">
              {filteredOrders.length === 0 ? (
                <p className="p-10 text-sm text-[#5B6472] text-center">No matching orders found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F5F6F8] text-left text-xs text-[#5B6472]">
                      <tr>
                        <th className="px-5 py-3.5 font-medium">Order / Date</th>
                        <th className="px-5 py-3.5 font-medium">Customer</th>
                        <th className="px-5 py-3.5 font-medium">Payment</th>
                        <th className="px-5 py-3.5 font-medium">Total</th>
                        <th className="px-5 py-3.5 font-medium">Status</th>
                        <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E8EE]">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-[#FAFBFA]">
                          <td className="px-5 py-3.5">
                            <span className="font-mono text-xs font-bold block tabular-nums">
                              {order.trackingNumber}
                            </span>
                            <span className="font-mono text-[10px] text-[#7E8983] block">
                              {order.id}
                            </span>
                            <span className="text-[11px] text-[#5B6472]">
                              {formatDateTime(order.createdAt)}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-[#0B0E14]">{order.customerName}</p>
                            <p className="text-xs text-[#5B6472] tabular-nums">{order.phone}</p>
                            <p className="text-xs text-[#7E8983]">{order.city}</p>
                          </td>
                          <td className="px-5 py-3.5 text-xs">
                            <p className="font-semibold text-[#0B0E14]">{order.paymentMethod}</p>
                            <p className={order.paymentStatus === 'Paid' ? 'text-[#FF7919] font-medium' : 'text-[#5B6472]'}>
                              {order.paymentStatus}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-[#0B0E14] tabular-nums">
                            {formatPkr(order.totalPkr)}
                          </td>
                          <td className="px-5 py-3.5">
                            <select
                              value={order.status}
                              onChange={(e) =>
                                handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold text-[#0B0E14] cursor-pointer"
                            >
                              {ORDER_STATUS_LIST.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                            <a
                              href={buildWhatsAppUrl(
                                order.phone,
                                `Assalam o Alaikum ${order.customerName}, regarding your ZYVORA order ${order.trackingNumber} (${formatPkr(order.totalPkr)}, Status: ${order.status}).`,
                              )}
                              target="_blank"
                              rel="noreferrer"
                              title="Message customer on WhatsApp"
                              className="inline-flex p-1.5 rounded-lg bg-[#FF7919]/10 text-[#FF7919] hover:bg-[#FF7919]/20"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E8EE] bg-white hover:bg-[#F5F6F8] text-xs font-semibold text-[#0B0E14] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#FF7919]" />
                              <span>View Full Details</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === 'customers' && (
          <CustomerManager
            token={token}
            customers={customers}
            onOpenOrder={(ord) => setSelectedOrder(ord)}
            onNotify={onNotify}
          />
        )}

        {/* SUPPORT */}
        {tab === 'support' && (
          <div className="space-y-4">
            {supportMessages.length === 0 ? (
              <div className="bg-white border border-[#E6E8EE] rounded-2xl p-10 text-center text-sm text-[#5B6472]">
                No customer support messages yet.
              </div>
            ) : (
              supportMessages.map((msg) => (
                <article
                  key={msg.id}
                  className="bg-white border border-[#E6E8EE] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-bold text-[#0B0E14]">{msg.name}</span>
                      <span className="text-[#5B6472] tabular-nums">· {msg.phone}</span>
                      <span className="text-xs text-[#7E8983]">· {formatShortDate(msg.createdAt)}</span>
                    </div>
                    <p className="text-sm text-[#3F4A45] leading-relaxed">{msg.message}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={buildWhatsAppUrl(
                        msg.phone,
                        `Hello ${msg.name}, replying from ZYVORA Support.`,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#FF7919]/10 text-[#FF7919] text-xs font-semibold hover:bg-[#FF7919]/20"
                    >
                      WhatsApp
                    </a>
                    <select
                      value={msg.status}
                      onChange={(e) =>
                        handleUpdateSupportStatus(msg.id, e.target.value as SupportStatus)
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs font-semibold"
                    >
                      {SUPPORT_STATUS_LIST.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteSupport(msg.id)}
                      aria-label="Delete support message"
                      className="p-1.5 text-[#7E8983] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {/* WEBSITE CUSTOMIZATION */}
        {tab === 'customization' && settings && token && (
          <WebsiteCustomizer
            token={token}
            settings={settings}
            products={products}
            onSettingsSaved={setSettings}
            onProductsChanged={() => loadDashboard(token)}
            onCatalogMutated={onCatalogMutated}
            onNotify={onNotify}
          />
        )}

        {/* SETTINGS */}
        {tab === 'settings' && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-3xl bg-white border border-[#E6E8EE] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#0B0E14]">Store Configuration</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">
                  WhatsApp Number (digits only)
                </label>
                <input
                  type="text"
                  required
                  value={settings.whatsappNumber}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      whatsappNumber: e.target.value.replace(/[^0-9]/g, ''),
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">Owner Order Email</label>
                <input
                  type="email"
                  required
                  value={settings.ownerEmail}
                  onChange={(e) => setSettings({ ...settings, ownerEmail: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">
                  Customer Support Email
                </label>
                <input
                  type="email"
                  required
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">
                  Free Shipping Above (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={settings.freeShippingThresholdPkr}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      freeShippingThresholdPkr: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">
                  Standard Shipping Fee (PKR)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={settings.shippingFeePkr}
                  onChange={(e) =>
                    setSettings({ ...settings, shippingFeePkr: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0B0E14]">
                  City / Location Label
                </label>
                <input
                  type="text"
                  required
                  value={settings.cityLabel}
                  onChange={(e) => setSettings({ ...settings, cityLabel: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0B0E14]">
                Top Announcement Bar Text
              </label>
              <input
                type="text"
                required
                value={settings.announcementText}
                onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
              />
            </div>

            <div className="rounded-xl bg-[#F5F6F8] border border-[#E6E8EE] p-3.5 text-xs text-[#4A5550]">
              {emailConfigured
                ? 'SMTP is configured. New order emails are delivered live to the Owner Order Email.'
                : 'SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not yet set. Orders are still saved and queued for email delivery once configured.'}
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </form>
        )}
      </main>

      {/* Order Full Details & Print Invoice Modal */}
      {selectedOrder && (
        <OrderInvoiceModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onUpdatePaymentStatus={handleUpdatePaymentStatus}
        />
      )}

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0E14]/50 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveProduct}
            className="bg-white rounded-2xl border border-[#E6E8EE] w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6E8EE] pb-4">
              <h2 className="font-display text-xl font-bold text-[#0B0E14]">
                {editingProductId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[#F5F6F8] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Product Name *</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Category *</label>
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] bg-white text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.enabled === false ? ' (Hidden)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Price (PKR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={productForm.pricePkr}
                  onChange={(e) =>
                    setProductForm({ ...productForm, pricePkr: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Compare-At Price (PKR)</label>
                <input
                  type="number"
                  min={0}
                  value={productForm.compareAtPricePkr ?? ''}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      compareAtPricePkr: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Description *</label>
              <textarea
                required
                rows={3}
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-[#E6E8EE] text-sm resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-6 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.bestSeller}
                  onChange={(e) =>
                    setProductForm({ ...productForm, bestSeller: e.target.checked })
                  }
                  className="rounded accent-[#FF7919]"
                />
                <span>Show in Best Sellers</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.featured}
                  onChange={(e) =>
                    setProductForm({ ...productForm, featured: e.target.checked })
                  }
                  className="rounded accent-[#FF7919]"
                />
                <span>Featured Product</span>
              </label>
            </div>

            {/* Color Variants & Image Upload */}
            <div className="space-y-3 pt-2 border-t border-[#E6E8EE]">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0B0E14]">
                  Color Variations &amp; Images
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const nextVariant: ProductVariant = {
                      id: `var-${Date.now()}`,
                      colorName: 'Silver',
                      colorHex: '#C5C9C4',
                      image:
                        productForm.images[0] ||
                        '/src/assets/images/zyvora_watch_titanium_1798256659796.jpg',
                      stock: 10,
                    };
                    setProductForm((prev) => ({
                      ...prev,
                      variants: [...prev.variants, nextVariant],
                    }));
                  }}
                  className="text-xs font-semibold text-[#FF7919] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Color</span>
                </button>
              </div>

              <div className="space-y-3">
                {productForm.variants.map((variant, idx) => (
                  <div
                    key={variant.id}
                    className="grid grid-cols-12 gap-2.5 items-center bg-[#F5F6F8] p-3 rounded-xl border border-[#E6E8EE]"
                  >
                    <input
                      type="color"
                      value={variant.colorHex}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], colorHex: e.target.value };
                        setProductForm({ ...productForm, variants: next });
                      }}
                      className="col-span-2 sm:col-span-1 h-9 w-full rounded cursor-pointer"
                    />
                    <input
                      type="text"
                      required
                      value={variant.colorName}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], colorName: e.target.value };
                        setProductForm({ ...productForm, variants: next });
                      }}
                      placeholder="Color"
                      className="col-span-6 sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={variant.stock}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], stock: Number(e.target.value) };
                        setProductForm({ ...productForm, variants: next });
                      }}
                      placeholder="Stock"
                      className="col-span-4 sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      value={variant.image}
                      onChange={(e) => {
                        const next = [...productForm.variants];
                        next[idx] = { ...next[idx], image: e.target.value };
                        setProductForm({ ...productForm, variants: next });
                      }}
                      placeholder="Image URL"
                      className="col-span-8 sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#E6E8EE] bg-white text-xs"
                    />
                    <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-1">
                      <label
                        title="Upload image file"
                        className="p-2 rounded-lg bg-white border border-[#E6E8EE] hover:border-[#FF7919] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#FF7919]" />
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={(e) => handleFileUpload(e, idx)}
                          className="hidden"
                        />
                      </label>
                      {productForm.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              variants: productForm.variants.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-2 text-[#7E8983] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {uploadingImage && (
                <p className="text-xs text-[#FF7919]">Uploading image to server...</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-[#E6E8EE]">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-[#E6E8EE] text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct || uploadingImage}
                className="px-6 py-2.5 rounded-xl bg-[#FF7919] hover:bg-[#E5660D] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {savingProduct ? 'Saving...' : editingProductId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
