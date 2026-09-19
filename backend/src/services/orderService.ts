import { Settings, ISettings } from '../models/Settings.js';
import { Product, IProduct } from '../models/Product.js';
import { IOrderItem } from '../models/Order.js';

export const getStoreSettings = async (): Promise<ISettings> => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({
      storeName: 'Bhomji Mart',
      phone: '+91 9876543210',
      email: 'support@bhomjimart.com',
      address: 'Main Market, Local City',
      minimumOrderValue: 100,
      deliveryCharge: 25,
      freeDeliveryThreshold: 500,
      serviceablePincodes: ['302001', '302002', '302003', '302004', '302015', '302020'],
      isStoreOpen: true,
      supportHours: '8:00 AM - 9:00 PM',
    });
  }
  return settings;
};

export const generateOrderNumber = (): string => {
  const now = new Date();
  const dateStr = now.toISOString().slice(2, 10).replace(/-/g, ''); // YYMMDD
  const randomStr = Math.floor(1000 + Math.random() * 9000);
  return `BM-${dateStr}-${randomStr}`;
};

export interface ProcessedCart {
  items: IOrderItem[];
  subtotal: number;
}

export const validateAndCalculateCart = async (
  rawItems: Array<{ productId: string; quantity: number }>
): Promise<ProcessedCart> => {
  const processedItems: IOrderItem[] = [];
  let subtotal = 0;

  for (const raw of rawItems) {
    const product = await Product.findById(raw.productId);

    if (!product) {
      throw new Error(`Product not found with ID: ${raw.productId}`);
    }

    if (!product.isActive) {
      throw new Error(`Product "${product.name}" is currently inactive`);
    }

    if (product.stockQuantity < raw.quantity) {
      throw new Error(
        `Insufficient stock for "${product.name}". Available: ${product.stockQuantity}, Requested: ${raw.quantity}`
      );
    }

    const itemTotal = product.sellingPrice * raw.quantity;
    subtotal += itemTotal;

    processedItems.push({
      product: product._id as any,
      name: product.name,
      price: product.sellingPrice,
      quantity: raw.quantity,
      unit: product.unit,
      image: product.images?.[0] || '',
      totalItemPrice: itemTotal,
    });
  }

  return {
    items: processedItems,
    subtotal,
  };
};

export const decrementProductStock = async (items: IOrderItem[]): Promise<void> => {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stockQuantity: -item.quantity },
    });
  }
};

export const restoreProductStock = async (items: IOrderItem[]): Promise<void> => {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stockQuantity: item.quantity },
    });
  }
};
