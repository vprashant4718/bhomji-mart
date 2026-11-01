export interface Category {
  _id: string;
  name: string;
  slug: string;
  icon?: string;
  image?: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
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
  mrp: number;
  sellingPrice: number;
  unit: string;
  stockQuantity: number;
  isActive: boolean;
  isPopular: boolean;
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

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Address {
  _id: string;
  recipientName: string;
  phone: string;
  streetAddress: string;
  landmark?: string;
  pincode: string;
  city: string;
  state: string;
  label?: 'Home' | 'Work' | 'Other';
  isDefault: boolean;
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
