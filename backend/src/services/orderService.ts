import { Settings, ISettings } from '../models/Settings.js';
import { Product, IProduct } from '../models/Product.js';
import { IOrderItem } from '../models/Order.js';
import { getActiveCampaigns, enrichProductWithPromotion } from './promotionService.js';

export const getStoreSettings = async (): Promise<ISettings> => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({
      storeName: 'Bhomji Mart - Grocery Express',
      phone: '+91 9876543210',
      email: 'support@bhomjimart.com',
      address: 'Bhomji Mart, Main Market, Mahapura, Ajmer Road, Jaipur, Rajasthan 302026',
      minimumOrderValue: 100,
      deliveryCharge: 25,
      freeDeliveryThreshold: 500,
      serviceablePincodes: ['302026'],
      isStoreOpen: true,
      supportHours: '8:00 AM - 9:00 PM',
      openingTime: '07:00 AM',
      closingTime: '10:00 PM',
      isCodEnabled: true,
      isRazorpayEnabled: true,
    });
  } else {
    // Automatically purge legacy unconfigured seed pincodes (e.g. 560038, 400001, 302001)
    // so only admin-configured pincodes (strictly starting with Mahapura 302026) are allowed
    const hasLegacySeed =
      settings.serviceablePincodes.includes('560038') ||
      settings.serviceablePincodes.includes('400001');

    if (hasLegacySeed) {
      const legacyDummyList = new Set([
        '302001', '302002', '302003', '302004', '302005', '302006',
        '302011', '302012', '302015', '302017', '302018', '302019', '302020',
        '302021', '302022', '302023', '302024', '302025', '302027', '302028',
        '302029', '302030', '302031', '302032', '302033', '302034', '302039',
        '560038', '560001', '560025', '560034', '560008', '560075', '110001', '400001'
      ]);
      const customPincodes = settings.serviceablePincodes.filter((p) => !legacyDummyList.has(p));
      settings.serviceablePincodes = Array.from(new Set(['302026', ...customPincodes]));
      await settings.save();
    } else {
      // Ensure existing pincodes array has no duplicates
      const uniquePins = Array.from(new Set(settings.serviceablePincodes));
      if (uniquePins.length !== settings.serviceablePincodes.length) {
        settings.serviceablePincodes = uniquePins;
        await settings.save();
      }
    }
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
  const campaigns = await getActiveCampaigns();

  for (const raw of rawItems) {
    if (!Number.isInteger(raw.quantity) || raw.quantity < 1 || raw.quantity > 99) {
      throw new Error('Item quantity must be a whole number between 1 and 99.');
    }

    const rawProduct = await Product.findById(raw.productId);

    if (!rawProduct) {
      throw new Error(`Product not found with ID: ${raw.productId}`);
    }

    if (!rawProduct.isActive) {
      throw new Error(`Product "${rawProduct.name}" is currently inactive`);
    }

    if (rawProduct.stockQuantity < raw.quantity) {
      throw new Error(
        `Insufficient stock for "${rawProduct.name}". Available: ${rawProduct.stockQuantity}, Requested: ${raw.quantity}`
      );
    }

    const product = enrichProductWithPromotion(rawProduct, campaigns);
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
  const decremented: IOrderItem[] = [];
  for (const item of items) {
    const updated = await Product.findOneAndUpdate(
      {
        _id: item.product,
        isActive: true,
        stockQuantity: { $gte: item.quantity },
      },
      {
        $inc: { stockQuantity: -item.quantity },
      },
      { new: true }
    );

    if (!updated) {
      // Rollback previously decremented items in this batch
      await restoreProductStock(decremented);
      throw new Error(`Insufficient stock for "${item.name}". Please review your cart.`);
    }

    decremented.push(item);
  }
};

export const restoreProductStock = async (items: IOrderItem[]): Promise<void> => {
  for (const item of items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stockQuantity: item.quantity },
    });
  }
};
