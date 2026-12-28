import {
  HomepageFeedResponse,
  Banner,
  Product,
  DeliveryLocation,
  LocationSuggestion,
  SearchProductsResponse,
  SearchSuggestionsResponse,
  TrendingSearchesResponse,
} from './types';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface RequestOptions extends RequestInit {
  data?: any;
}

let isRefreshing = false;
let refreshSubscribers: Array<(token: string | null) => void> = [];

function onRefreshed(token: string | null) {
  const subs = [...refreshSubscribers];
  refreshSubscribers = [];
  subs.forEach((callback) => callback(token));
}

async function request<T>(endpoint: string, options: RequestOptions = {}, isRetry = false): Promise<T> {
  const { data, headers, ...customConfig } = options;

  // Retrieve token from localStorage as fallback for cross-domain dev
  const token = typeof window !== 'undefined' ? localStorage.getItem('bm_token') : null;

  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  const config: RequestInit = {
    ...customConfig,
    headers: defaultHeaders,
    credentials: 'include', // Ensures HTTP-only cookie is sent
  };

  if (data) {
    config.body = JSON.stringify(data);
  }

  const url = `${API_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  let response: Response;
  try {
    response = await fetch(url, config);
  } catch (networkErr: any) {
    // Resilient single retry if the server was momentarily renegotiating connection
    if (!isRetry) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      try {
        response = await fetch(url, config);
      } catch {
        throw new Error(
          'Unable to reach Bhomji Mart store services. Please verify the backend server is running on port 5000.'
        );
      }
    } else {
      throw new Error(
        'Unable to reach Bhomji Mart store services. Please verify the backend server is running on port 5000.'
      );
    }
  }

  // Auto Refresh Token Handling on 401 Unauthorized
  if (
    response.status === 401 &&
    !isRetry &&
    !endpoint.includes('/auth/login') &&
    !endpoint.includes('/auth/otp') &&
    !endpoint.includes('/auth/refresh-token')
  ) {
    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetch(`${API_URL}/auth/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });
        const refreshData = await refreshRes.json();
        if (refreshRes.ok && refreshData.token) {
          if (typeof window !== 'undefined') {
            localStorage.setItem('bm_token', refreshData.token);
          }
          isRefreshing = false;
          onRefreshed(refreshData.token);
          // Retry original request with new token
          return request<T>(endpoint, options, true);
        } else {
          isRefreshing = false;
          if (typeof window !== 'undefined') {
            localStorage.removeItem('bm_token');
          }
          onRefreshed(null);
        }
      } catch {
        isRefreshing = false;
        if (typeof window !== 'undefined') {
          localStorage.removeItem('bm_token');
        }
        onRefreshed(null);
      }
    } else {
      // Queue requests while token refresh is in flight
      return new Promise<T>((resolve, reject) => {
        refreshSubscribers.push((newToken: string | null) => {
          if (!newToken) {
            reject(new Error('Session expired. Please log in again.'));
            return;
          }
          const retriedOptions = {
            ...options,
            headers: {
              ...options.headers,
              Authorization: `Bearer ${newToken}`,
            },
          };
          request<T>(endpoint, retriedOptions, true).then(resolve).catch(reject);
        });
      });
    }
  }

  const result = await response.json().catch(() => ({
    success: false,
    message: 'Failed to parse JSON response from server',
  }));

  if (!response.ok) {
    throw new Error(result.message || 'Something went wrong with the request');
  }

  return result as T;
}

export const api = {
  // Auth
  requestOtp: (phone: string) =>
    request<{
      success: boolean;
      message: string;
      expiresIn: number;
      resendCooldown: number;
    }>('/auth/otp/request', {
      method: 'POST',
      data: { phone },
    }),

  verifyOtp: (data: { phone: string; otp: string; name?: string }) =>
    request<{
      success: boolean;
      message: string;
      token: string;
      refreshToken?: string;
      isNewUser: boolean;
      user: any;
    }>('/auth/otp/verify', {
      method: 'POST',
      data,
    }),

  refreshToken: () =>
    request<{
      success: boolean;
      token: string;
      refreshToken: string;
      user: any;
    }>('/auth/refresh-token', {
      method: 'POST',
    }),

  register: (data: { name: string; email: string; phone: string; password: string }) =>
    request<{ success: boolean; token: string; user: any }>('/auth/register', {
      method: 'POST',
      data,
    }),

  login: (data: { email: string; password: string }) =>
    request<{ success: boolean; token: string; user: any }>('/auth/login', {
      method: 'POST',
      data,
    }),

  logout: () =>
    request<{ success: boolean; message: string }>('/auth/logout', {
      method: 'POST',
    }),

  getSession: () =>
    request<{ success: boolean; user: any }>('/auth/session', {
      method: 'GET',
    }),

  getMe: () =>
    request<{ success: boolean; user: any }>('/auth/me', {
      method: 'GET',
    }),

  updateProfile: (data: { name?: string; phone?: string }) =>
    request<{ success: boolean; user: any }>('/auth/profile', {
      method: 'PUT',
      data,
    }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'PUT',
      data,
    }),

  deleteAccount: (data: { password: string }) =>
    request<{ success: boolean; message: string }>('/auth/account', {
      method: 'DELETE',
      data,
    }),

  // Addresses
  getAddresses: () =>
    request<{ success: boolean; count: number; addresses: any[] }>('/addresses', {
      method: 'GET',
    }),

  createAddress: (data: any) =>
    request<{ success: boolean; address: any }>('/addresses', {
      method: 'POST',
      data,
    }),

  updateAddress: (id: string, data: any) =>
    request<{ success: boolean; address: any }>(`/addresses/${id}`, {
      method: 'PUT',
      data,
    }),

  deleteAddress: (id: string) =>
    request<{ success: boolean; message: string }>(`/addresses/${id}`, {
      method: 'DELETE',
    }),

  // Categories
  getCategories: () =>
    request<{ success: boolean; count: number; categories: any[] }>('/categories', {
      method: 'GET',
    }),

  // Homepage Merchandising & Discovery Feed
  getHomepageFeed: () =>
    request<HomepageFeedResponse>('/homepage/feed', {
      method: 'GET',
    }),

  getBanners: () =>
    request<{ success: boolean; banners: Banner[] }>('/homepage/banners', {
      method: 'GET',
    }),

  getBuyAgainProducts: () =>
    request<{ success: boolean; products: Product[] }>('/homepage/buy-again', {
      method: 'GET',
    }),

  // Products
  getProducts: (params?: Record<string, any>) => {
    const query = params
      ? '?' +
        Object.entries(params)
          .filter(([_, v]) => v !== undefined && v !== null && v !== '')
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : '';
    return request<{
      success: boolean;
      products: any[];
      pagination: { total: number; page: number; limit: number; pages: number };
      correctedQuery?: string;
      didYouMean?: string;
      availableBrands?: string[];
      availableCategories?: { _id: string; name: string; slug: string; count: number }[];
      priceRange?: { min: number; max: number };
    }>(`/products${query}`, { method: 'GET' });
  },

  // Intelligent Search Engine APIs
  searchProducts: (params?: Record<string, any>) => {
    const query = params
      ? '?' +
        Object.entries(params)
          .filter(([_, v]) => v !== undefined && v !== null && v !== '')
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&')
      : '';
    return request<SearchProductsResponse>(`/products/search${query}`, { method: 'GET' });
  },

  getSearchSuggestions: (q: string, limit = 6) =>
    request<SearchSuggestionsResponse>(
      `/products/search/suggestions?q=${encodeURIComponent(q)}&limit=${limit}`,
      { method: 'GET' }
    ),

  getTrendingSearches: () =>
    request<TrendingSearchesResponse>('/products/search/trending', {
      method: 'GET',
    }),

  getProductBySlugOrId: (idOrSlug: string) =>
    request<{ success: boolean; product: any }>(`/products/${idOrSlug}`, {
      method: 'GET',
    }),

  // Settings & Pincode
  getSettings: () =>
    request<{ success: boolean; settings: any }>('/settings', {
      method: 'GET',
    }),

  validatePincode: (pincode: string) =>
    request<{ success: boolean; pincode: string; isServiceable: boolean; message: string }>(
      '/orders/validate-pincode',
      { method: 'POST', data: { pincode } }
    ),

  // Location & Serviceability (Backend Geocoding & Store Coverage)
  reverseGeocode: (latitude: number, longitude: number, accuracy?: number) =>
    request<{
      success: boolean;
      location: DeliveryLocation;
      isServiceable: boolean;
      serviceablePincodes?: string[];
      message: string;
    }>('/location/reverse-geocode', {
      method: 'POST',
      data: { latitude, longitude, accuracy },
    }),

  searchLocation: (query: string) =>
    request<{
      success: boolean;
      suggestions: LocationSuggestion[];
    }>('/location/search', {
      method: 'POST',
      data: { query },
    }),

  checkLocationServiceability: (pincode: string, latitude?: number, longitude?: number) =>
    request<{
      success: boolean;
      pincode: string;
      isServiceable: boolean;
      message: string;
    }>('/location/check-serviceability', {
      method: 'POST',
      data: { pincode, latitude, longitude },
    }),

  // Orders & Cart
  getCheckoutSummary: (
    items: Array<{ productId: string; quantity: number }>,
    pincode?: string,
    couponCode?: string
  ) =>
    request<{
      success: boolean;
      summary: {
        itemCount: number;
        subtotal: number;
        discountAmount?: number;
        coupon?: {
          code: string;
          title: string;
          discountAmount: number;
          discountType: string;
          discountValue: number;
          message: string;
        } | null;
        couponError?: string | null;
        deliveryFee: number;
        total: number;
        minimumOrderValue: number;
        freeDeliveryThreshold: number;
        isMinOrderMet: boolean;
        isPincodeServiceable: boolean;
        serviceablePincodes: string[];
      };
      items: any[];
    }>('/orders/checkout-summary', {
      method: 'POST',
      data: { items, pincode, couponCode },
    }),

  validateCoupon: (code: string, subtotal: number) =>
    request<{
      success: boolean;
      message: string;
      coupon: {
        code: string;
        title: string;
        discountType: string;
        discountValue: number;
      };
      discountAmount: number;
      finalTotal: number;
    }>('/promotions/validate-coupon', {
      method: 'POST',
      data: { code, subtotal },
    }),

  getActivePromotions: () =>
    request<{ success: boolean; count: number; campaigns: any[]; coupons?: any[] }>(
      '/promotions/active',
      { method: 'GET' }
    ),

  createOrder: (data: {
    items: Array<{ productId: string; quantity: number }>;
    addressId?: string;
    shippingAddress?: any;
    paymentMethod: 'COD' | 'ONLINE';
    notes?: string;
    couponCode?: string;
  }) =>
    request<{
      success: boolean;
      message?: string;
      order: any;
      razorpay?: { orderId: string; amount: number; currency: string; keyId: string; isMock: boolean };
    }>('/orders', { method: 'POST', data }),

  getMyOrders: (params?: { page?: number; limit?: number; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', String(params.page));
    if (params?.limit) query.append('limit', String(params.limit));
    if (params?.status) query.append('status', params.status);
    const qStr = query.toString();
    return request<{
      success: boolean;
      count: number;
      orders: any[];
      pagination?: { total: number; page: number; limit: number; pages: number };
    }>(`/orders/my-orders${qStr ? `?${qStr}` : ''}`, {
      method: 'GET',
    });
  },

  getOrderById: (id: string) =>
    request<{ success: boolean; order: any; payment: any }>(`/orders/${id}`, {
      method: 'GET',
    }),

  cancelOrder: (id: string, reason?: string) =>
    request<{ success: boolean; message: string; order: any }>(`/orders/${id}/cancel`, {
      method: 'POST',
      data: { reason },
    }),

  // Payments
  createRazorpayOrder: (orderId: string) =>
    request<{
      success: boolean;
      alreadyPaid?: boolean;
      message?: string;
      razorpay?: { orderId: string; amount: number; currency: string; keyId: string };
      order: any;
    }>('/payments/create-order', {
      method: 'POST',
      data: { orderId },
    }),

  verifyRazorpayPayment: (data: {
    orderId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    request<{ success: boolean; message: string; order: any; payment?: any }>('/payments/verify', {
      method: 'POST',
      data,
    }),

  markPaymentFailed: (data: { orderId: string; razorpayPaymentId?: string; reason?: string }) =>
    request<{ success: boolean; message: string; order: any }>('/payments/mark-failed', {
      method: 'POST',
      data,
    }),

  reconcilePaymentStatus: (orderId: string) =>
    request<{ success: boolean; order: any; payment: any }>(`/payments/reconcile/${orderId}`, {
      method: 'POST',
    }),

  // Notifications
  getNotifications: (params?: { limit?: number; page?: number; unreadOnly?: boolean }) => {
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.unreadOnly) searchParams.set('unreadOnly', 'true');
    const q = searchParams.toString();
    return request<{
      success: boolean;
      unreadCount: number;
      count: number;
      notifications: any[];
      pagination?: {
        total: number;
        page: number;
        limit: number;
        pages: number;
      };
    }>(`/notifications${q ? `?${q}` : ''}`, {
      method: 'GET',
    });
  },

  markNotificationAsRead: (id: string) =>
    request<{ success: boolean; message: string; notification?: any }>(
      `/notifications/${id}/read`,
      {
        method: 'PATCH',
      }
    ),
};
