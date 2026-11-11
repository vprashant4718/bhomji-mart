export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface Banner {
  _id: string;
  title: string;
  image: string;
  link?: string;
  imageAlt?: string;
  subtitle?: string;
  badgeText?: string;
  badgeIcon?: string;
  primaryCtaText?: string;
  primaryCtaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  bgGradient?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  category: {
    _id: string;
    name: string;
    slug: string;
    icon?: string;
  };
  images: string[];
  description?: string;
  brand?: string;
  searchKeywords?: string[];
  aliases?: string[];
  mrp: number;
  sellingPrice: number;
  unit: string;
  stockQuantity: number;
  isActive: boolean;
  isPopular: boolean;
  isDailyEssential?: boolean;
  isFeatured?: boolean;
  campaign?: {
    id: string;
    title: string;
    badgeText: string;
    badgeColor?: string;
    discountType: 'percentage' | 'flat';
    discountValue: number;
    originalSellingPrice: number;
    campaignPrice: number;
    totalDiscountPercent: number;
    endDate?: string;
  };
  createdAt: string;
}

export interface SearchSuggestionItem {
  id: string;
  name: string;
  slug: string;
  brand?: string;
  image: string;
  sellingPrice: number;
  mrp: number;
  unit: string;
  inStock: boolean;
  categoryName?: string;
  categorySlug?: string;
  highlightedName: string;
}

export interface SearchSuggestionsResponse {
  success: boolean;
  query: string;
  correctedQuery?: string;
  suggestions: SearchSuggestionItem[];
  matchingCategories: { _id: string; name: string; slug: string }[];
  brandSuggestions: string[];
}

export interface SearchProductsResponse {
  success: boolean;
  query: string;
  correctedQuery?: string;
  didYouMean?: string;
  products: Product[];
  total: number;
  availableBrands: string[];
  availableCategories: { _id: string; name: string; slug: string; count: number }[];
  priceRange: { min: number; max: number };
  pagination: {
    page: number;
    limit: number;
    pages: number;
    total: number;
  };
}

export interface TrendingSearchesResponse {
  success: boolean;
  trending: { label: string; query: string; icon?: string }[];
  popularCategories: { name: string; slug: string; icon?: string }[];
}

export interface HomepageFeedResponse {
  success: boolean;
  banners: Banner[];
  categories: Category[];
  sections: {
    bestsellers: Product[];
    dailyEssentials: Product[];
    deals: Product[];
    freshArrivals: Product[];
    categoryShelves: {
      category: Category;
      products: Product[];
    }[];
    buyAgain: Product[];
  };
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DeliveryLocation {
  pincode: string;
  area: string;
  locality?: string;
  city: string;
  state?: string;
  formattedAddress: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  houseNo?: string;
  building?: string;
  street?: string;
  landmark?: string;
  isServiceable: boolean;
  needsPincodeConfirmation?: boolean;
  isOutsideJaipur?: boolean;
  provider?: string;
  deliveryInstructions?: string;
}

export interface LocationSuggestion {
  placeId: string;
  description: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  isServiceable: boolean;
}

export interface Address {
  _id: string;
  recipientName: string;
  phone: string;
  streetAddress: string;
  houseNo?: string;
  building?: string;
  locality?: string;
  landmark?: string;
  formattedAddress?: string;
  pincode: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  label?: 'Home' | 'Work' | 'Other';
  isDefault: boolean;
  isConfirmed?: boolean;
  deliveryInstructions?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationItem {
  _id: string;
  type: 'NEW_ORDER' | 'LOW_STOCK' | 'ORDER_CANCELLED' | 'GENERAL' | 'ORDER_STATUS';
  title: string;
  message: string;
  referenceId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
  unit: string;
  image?: string;
  totalItemPrice: number;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customer: {
    _id: string;
    name: string;
    email: string;
    phone: string;
  };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  orderStatus:
    | 'Pending'
    | 'Confirmed'
    | 'Preparing'
    | 'Out for Delivery'
    | 'Delivered'
    | 'Cancelled';
  paymentMethod: 'COD' | 'ONLINE';
  paymentStatus: 'Pending' | 'Paid' | 'Failed';
  shippingAddress: {
    recipientName: string;
    phone: string;
    streetAddress: string;
    landmark?: string;
    pincode: string;
    city: string;
    state: string;
  };
  cancelReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
}

export interface StoreSettings {
  storeName: string;
  phone: string;
  email: string;
  address: string;
  minimumOrderValue: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  serviceablePincodes: string[];
  isStoreOpen: boolean;
  supportHours: string;
}
