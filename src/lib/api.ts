import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { handleFirestoreError, OperationType } from '../firestoreErrors';
import type {
  AdminStats,
  Category,
  CustomerRecord,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  PublicStoreConfig,
  StoreSettings,
  SupportMessage,
  SupportStatus,
} from '../types';

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${response.status})`);
  }
  return data as T;
}

async function downloadCsv(url: string, filename: string, token: string): Promise<void> {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`Export failed (${response.status})`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

async function mirrorOrderToFirestore(order: Order): Promise<void> {
  try {
    await addDoc(collection(db, 'orders'), {
      trackingNumber: order.trackingNumber.slice(0, 40),
      customerId: (order.customerId || '').slice(0, 40),
      customerName: order.customerName.slice(0, 120),
      phone: order.phone.slice(0, 25),
      email: (order.email || '').slice(0, 160),
      city: order.city.slice(0, 80),
      address: order.address.slice(0, 500),
      notes: (order.notes || '').slice(0, 500),
      paymentMethod: 'COD',
      paymentStatus: order.paymentStatus || 'Unpaid',
      status: 'Pending',
      items: order.items.slice(0, 25).map((item) => ({
        productId: item.productId,
        productName: item.productName,
        selectedColor: item.selectedColor,
        unitPricePkr: item.unitPricePkr,
        quantity: item.quantity,
        lineTotalPkr: item.lineTotalPkr,
        image: item.image,
      })),
      subtotalPkr: order.subtotalPkr,
      shippingPkr: order.shippingPkr,
      totalPkr: order.totalPkr,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    } catch {
      // Order is already persisted on the backend
    }
  }
}

async function mirrorSupportToFirestore(msg: SupportMessage): Promise<void> {
  try {
    await addDoc(collection(db, 'supportMessages'), {
      name: msg.name.slice(0, 120),
      phone: msg.phone.slice(0, 25),
      message: msg.message.slice(0, 1500),
      status: 'New',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, 'supportMessages');
    } catch {
      // Already saved on server
    }
  }
}

async function mirrorNewsletterToFirestore(email: string): Promise<void> {
  try {
    await addDoc(collection(db, 'newsletterSubscribers'), {
      email: email.trim().toLowerCase().slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.CREATE, 'newsletterSubscribers');
    } catch {
      // Already saved on server
    }
  }
}

export const api = {
  getConfig: () => requestJson<PublicStoreConfig>('/api/config'),
  getCategories: () => requestJson<{ categories: Category[] }>('/api/categories'),
  getProducts: (params?: { search?: string; category?: string; sort?: string; bestSeller?: boolean; featured?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.bestSeller) qs.set('bestSeller', 'true');
    if (params?.featured) qs.set('featured', 'true');
    const queryStr = qs.toString();
    return requestJson<{ products: Product[] }>(`/api/products${queryStr ? `?${queryStr}` : ''}`);
  },
  getProduct: (idOrSlug: string) =>
    requestJson<{ product: Product }>(`/api/products/${encodeURIComponent(idOrSlug)}`),

  createOrder: async (payload: {
    customerName: string;
    phone: string;
    email?: string;
    city: string;
    address: string;
    notes?: string;
    items: { productId: string; selectedColor: string; quantity: number }[];
  }) => {
    const data = await requestJson<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    void mirrorOrderToFirestore(data.order);
    return data.order;
  },

  trackOrder: (trackingNumber: string, phone: string) => {
    const qs = new URLSearchParams({ trackingNumber, phone });
    return requestJson<{ order: Omit<Order, 'id' | 'address' | 'phone' | 'ownerEmailStatus' | 'customerId'> }>(
      `/api/orders/track?${qs.toString()}`,
    );
  },

  submitSupport: async (payload: { name: string; phone: string; message: string }) => {
    const data = await requestJson<{ message: SupportMessage }>('/api/support', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    void mirrorSupportToFirestore(data.message);
    return data.message;
  },

  subscribeNewsletter: async (email: string) => {
    const data = await requestJson<{ alreadySubscribed: boolean }>('/api/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    if (!data.alreadySubscribed) {
      void mirrorNewsletterToFirestore(email);
    }
    return data;
  },

  // Admin auth
  adminStatus: () => requestJson<{ needsSetup: boolean; usernameHint: string }>('/api/admin/status'),
  adminClaim: (username: string, password: string) =>
    requestJson<{ token: string; expiresAt: number; admin: { username: string } }>(
      '/api/admin/claim',
      { method: 'POST', body: JSON.stringify({ username, password }) },
    ),
  adminLogin: (username: string, password: string) =>
    requestJson<{ token: string; expiresAt: number; admin: { username: string } }>(
      '/api/admin/login',
      { method: 'POST', body: JSON.stringify({ username, password }) },
    ),
  adminLogout: (token: string) =>
    requestJson<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }, token),
  adminSession: (token: string) =>
    requestJson<{ authenticated: boolean; admin: { username: string }; expiresAt: number }>(
      '/api/admin/session',
      {},
      token,
    ),

  // Protected admin stats
  adminStats: (token: string) => requestJson<{ stats: AdminStats }>('/api/admin/stats', {}, token),

  // Protected category management
  adminCategories: (token: string) =>
    requestJson<{ categories: Category[] }>('/api/admin/categories', {}, token),
  adminCreateCategory: (
    token: string,
    payload: { name: string; description: string; image: string; enabled?: boolean; sortOrder?: number },
  ) =>
    requestJson<{ category: Category }>(
      '/api/admin/categories',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),
  adminUpdateCategory: (
    token: string,
    id: string,
    payload: { name: string; description: string; image: string; enabled: boolean; sortOrder?: number },
  ) =>
    requestJson<{ category: Category }>(
      `/api/admin/categories/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    ),
  adminReorderCategories: (token: string, orderedIds: string[]) =>
    requestJson<{ categories: Category[] }>(
      '/api/admin/categories/reorder',
      { method: 'POST', body: JSON.stringify({ orderedIds }) },
      token,
    ),
  adminDeleteCategory: (token: string, id: string, reassignTo?: string) => {
    const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
    return requestJson<{ ok: boolean; reassignedCount?: number }>(
      `/api/admin/categories/${encodeURIComponent(id)}${qs}`,
      { method: 'DELETE' },
      token,
    );
  },

  // Protected products
  adminCreateProduct: (token: string, payload: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>) =>
    requestJson<{ product: Product }>(
      '/api/admin/products',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),
  adminUpdateProduct: (
    token: string,
    id: string,
    payload: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>,
  ) =>
    requestJson<{ product: Product }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    ),
  adminDeleteProduct: (token: string, id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/products/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token,
    ),

  // Protected orders
  adminOrders: (
    token: string,
    params?: { search?: string; status?: string; dateFrom?: string; dateTo?: string },
  ) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status && params.status !== 'All') qs.set('status', params.status);
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    const s = qs.toString();
    return requestJson<{ orders: Order[] }>(`/api/admin/orders${s ? `?${s}` : ''}`, {}, token);
  },
  adminUpdateOrderStatus: (token: string, id: string, status: OrderStatus) =>
    requestJson<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token,
    ),
  adminUpdatePaymentStatus: (token: string, id: string, paymentStatus: PaymentStatus) =>
    requestJson<{ order: Order }>(
      `/api/admin/orders/${encodeURIComponent(id)}/payment`,
      { method: 'PATCH', body: JSON.stringify({ paymentStatus }) },
      token,
    ),

  // Protected customers
  adminCustomers: (token: string, search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return requestJson<{ customers: CustomerRecord[] }>(`/api/admin/customers${qs}`, {}, token);
  },
  adminCustomerDetail: (token: string, id: string) =>
    requestJson<{ customer: CustomerRecord; orders: Order[] }>(
      `/api/admin/customers/${encodeURIComponent(id)}`,
      {},
      token,
    ),

  // CSV Exports
  adminExportOrdersCsv: (token: string) =>
    downloadCsv('/api/admin/export/orders.csv', 'zyvora-orders.csv', token),
  adminExportCustomersCsv: (token: string) =>
    downloadCsv('/api/admin/export/customers.csv', 'zyvora-customers.csv', token),

  // Protected support & settings
  adminSupport: (token: string) =>
    requestJson<{ messages: SupportMessage[] }>('/api/admin/support', {}, token),
  adminUpdateSupport: (token: string, id: string, status: SupportStatus) =>
    requestJson<{ message: SupportMessage }>(
      `/api/admin/support/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token,
    ),
  adminDeleteSupport: (token: string, id: string) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/support/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token,
    ),
  adminSettings: (token: string) =>
    requestJson<{ settings: StoreSettings; emailConfigured: boolean }>('/api/admin/settings', {}, token),
  adminUpdateSettings: (
    token: string,
    payload: Omit<StoreSettings, 'brandName' | 'updatedAt'>,
  ) =>
    requestJson<{ settings: StoreSettings; emailConfigured: boolean }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    ),
  adminUploadImage: (token: string, dataUrl: string) =>
    requestJson<{ url: string }>(
      '/api/admin/uploads/image',
      { method: 'POST', body: JSON.stringify({ dataUrl }) },
      token,
    ),
  adminUpdateProductFlags: (
    token: string,
    id: string,
    flags: { featured?: boolean; bestSeller?: boolean },
  ) =>
    requestJson<{ product: Product }>(
      `/api/admin/products/${encodeURIComponent(id)}/flags`,
      { method: 'PATCH', body: JSON.stringify(flags) },
      token,
    ),
};
