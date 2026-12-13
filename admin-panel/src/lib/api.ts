const API_BASE = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Helper to retrieve token from localStorage
export const getAuthToken = (): string | null => {
  return localStorage.getItem('gm_admin_token');
};

export const setAuthToken = (token: string | null) => {
  if (token) {
    localStorage.setItem('gm_admin_token', token);
  } else {
    localStorage.removeItem('gm_admin_token');
  }
};

async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  headers.set('X-Client-App', 'admin-panel');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include', // Support HTTP cookies
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return data;
}

// Auth API
export const apiLogin = (credentials: { email: string; password: string }) =>
  apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const apiGetMe = () => apiRequest('/auth/me');

export const apiLogout = () =>
  apiRequest('/auth/logout', {
    method: 'POST',
  });

// Admin Stats
export const apiGetAdminStats = () => apiRequest('/admin/stats');

// Categories
export const apiGetAdminCategories = (params?: { page?: number; limit?: number; search?: string }) => {
  const query = new URLSearchParams();
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  if (params?.search) query.append('search', params.search);
  const qStr = query.toString();
  return apiRequest(`/admin/categories${qStr ? `?${qStr}` : ''}`);
};

export const apiCreateCategory = (categoryData: any) =>
  apiRequest('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(categoryData),
  });

export const apiUpdateCategory = (id: string, categoryData: any) =>
  apiRequest(`/admin/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(categoryData),
  });

export const apiDeleteCategory = (id: string) =>
  apiRequest(`/admin/categories/${id}`, {
    method: 'DELETE',
  });

// Products & Inventory
export const apiGetAdminProducts = (params?: {
  category?: string;
  search?: string;
  status?: string;
  lowStock?: boolean | string;
  page?: number;
  limit?: number;
}) => {
  const query = new URLSearchParams();
  if (params?.category) query.append('category', params.category);
  if (params?.search) query.append('search', params.search);
  if (params?.status) query.append('status', params.status);
  if (params?.lowStock !== undefined && params?.lowStock !== false) {
    query.append('lowStock', String(params.lowStock));
  }
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qStr = query.toString();
  return apiRequest(`/admin/products${qStr ? `?${qStr}` : ''}`);
};

export const apiCreateProduct = (productData: any) =>
  apiRequest('/admin/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });

export const apiUpdateProduct = (id: string, productData: any) =>
  apiRequest(`/admin/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(productData),
  });

export const apiDeleteProduct = (id: string) =>
  apiRequest(`/admin/products/${id}`, {
    method: 'DELETE',
  });

export const apiUpdateStock = (id: string, stockQuantity: number) =>
  apiRequest(`/admin/products/${id}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ stockQuantity }),
  });

// Orders
export const apiGetAdminOrders = (params?: {
  status?: string;
  paymentStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
}) => {
  const query = new URLSearchParams();
  if (params?.status && params.status !== 'All') query.append('status', params.status);
  if (params?.paymentStatus) query.append('paymentStatus', params.paymentStatus);
  if (params?.search) query.append('search', params.search);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qStr = query.toString();
  return apiRequest(`/admin/orders${qStr ? `?${qStr}` : ''}`);
};

export const apiUpdateOrderStatus = (id: string, orderStatus: string, cancelReason?: string) =>
  apiRequest(`/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ orderStatus, cancelReason }),
  });

export const apiGetOrderById = (id: string) => apiRequest(`/orders/${id}`);

// Customers
export const apiGetAdminCustomers = (params?: { page?: number; limit?: number; search?: string }) => {
  const query = new URLSearchParams();
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  if (params?.search) query.append('search', params.search);
  const qStr = query.toString();
  return apiRequest(`/admin/customers${qStr ? `?${qStr}` : ''}`);
};

// Payments
export const apiGetAdminPayments = (params?: {
  status?: string;
  gateway?: string;
  page?: number;
  limit?: number;
  search?: string;
}) => {
  const query = new URLSearchParams();
  if (params?.status) query.append('status', params.status);
  if (params?.gateway) query.append('gateway', params.gateway);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  if (params?.search) query.append('search', params.search);
  const qStr = query.toString();
  return apiRequest(`/admin/payments${qStr ? `?${qStr}` : ''}`);
};

export const apiReconcileAdminPayment = (paymentId: string) =>
  apiRequest(`/admin/payments/${paymentId}/reconcile`, {
    method: 'POST',
  });

// Store Settings
export const apiGetSettings = () => apiRequest('/settings');

export const apiUpdateSettings = (settingsData: any) =>
  apiRequest('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(settingsData),
  });

// Notifications
export const apiGetNotifications = () => apiRequest('/admin/notifications');

export const apiMarkNotificationRead = (id: string) =>
  apiRequest(`/admin/notifications/${id}/read`, {
    method: 'PATCH',
  });

// Image Upload (Cloudinary / Fallback)
export const apiUploadImage = async (
  file: File,
  folder = 'catalog'
): Promise<{ success: boolean; url: string; publicId: string; isCloudinary: boolean }> => {
  const formData = new FormData();
  formData.append('image', file);
  return apiRequest(`/upload?folder=${encodeURIComponent(folder)}`, {
    method: 'POST',
    body: formData,
  });
};

// Promotions & Discounts (Campaigns & Coupons)
export const apiGetPromotions = (params?: {
  type?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) => {
  const query = new URLSearchParams();
  if (params?.type) query.append('type', params.type);
  if (params?.status) query.append('status', params.status);
  if (params?.search) query.append('search', params.search);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qStr = query.toString();
  return apiRequest(`/admin/promotions${qStr ? `?${qStr}` : ''}`);
};

export const apiGetPromotionById = (id: string) => apiRequest(`/admin/promotions/${id}`);

export const apiCreatePromotion = (data: any) =>
  apiRequest('/admin/promotions', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const apiUpdatePromotion = (id: string, data: any) =>
  apiRequest(`/admin/promotions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });

export const apiTogglePromotionStatus = (id: string) =>
  apiRequest(`/admin/promotions/${id}/toggle`, {
    method: 'PATCH',
  });

export const apiDeletePromotion = (id: string) =>
  apiRequest(`/admin/promotions/${id}`, {
    method: 'DELETE',
  });

// Banners & Merchandising
export const apiGetAdminBanners = (params?: { page?: number; limit?: number }) => {
  const query = new URLSearchParams();
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qStr = query.toString();
  return apiRequest(`/admin/banners${qStr ? `?${qStr}` : ''}`);
};

export const apiGetAdminBannerById = (id: string) => apiRequest(`/admin/banners/${id}`);

export const apiCreateBanner = (bannerData: any) =>
  apiRequest('/admin/banners', {
    method: 'POST',
    body: JSON.stringify(bannerData),
  });

export const apiUpdateBanner = (id: string, bannerData: any) =>
  apiRequest(`/admin/banners/${id}`, {
    method: 'PUT',
    body: JSON.stringify(bannerData),
  });

export const apiToggleBannerStatus = (id: string) =>
  apiRequest(`/admin/banners/${id}/toggle`, {
    method: 'PATCH',
  });

export const apiDeleteBanner = (id: string) =>
  apiRequest(`/admin/banners/${id}`, {
    method: 'DELETE',
  });

