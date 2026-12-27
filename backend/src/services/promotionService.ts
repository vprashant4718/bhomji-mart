import { Promotion, IPromotion } from '../models/Promotion.js';

export interface EnrichedProductCampaign {
  id: string;
  title: string;
  badgeText: string;
  badgeColor?: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  originalSellingPrice: number;
  campaignPrice: number;
  totalDiscountPercent: number;
  endDate?: Date;
}

/**
 * Fetch all currently active, valid campaigns (non-coupon)
 */
export async function getActiveCampaigns(): Promise<any[]> {
  const now = new Date();
  return Promotion.find({
    type: 'CAMPAIGN',
    isActive: true,
    startDate: { $lte: now },
    $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }],
  }).lean();
}

/**
 * Enriches a product with promotional campaign discount and custom badge if applicable
 */
export function enrichProductWithPromotion(
  product: any,
  activeCampaigns: any[]
): any {
  if (!activeCampaigns || activeCampaigns.length === 0) {
    return product;
  }

  const pObj = product.toObject ? product.toObject() : { ...product };
  const prodId = (pObj._id || '').toString();
  const catId = (pObj.category?._id || pObj.category || '').toString();

  // Find all campaigns that target this product
  const applicableCampaigns = activeCampaigns.filter((camp) => {
    if (camp.targetType === 'ALL') return true;

    if (camp.targetType === 'PRODUCT' && Array.isArray(camp.targetProducts)) {
      return camp.targetProducts.some((tId: any) => tId.toString() === prodId);
    }

    if (camp.targetType === 'CATEGORY' && Array.isArray(camp.targetCategories)) {
      return camp.targetCategories.some((tId: any) => tId.toString() === catId);
    }

    return false;
  });

  if (applicableCampaigns.length === 0) {
    return pObj;
  }

  // Find the campaign providing the highest customer savings
  let bestCampaign: IPromotion | null = null;
  let maxSavings = 0;
  let calculatedCampaignPrice = pObj.sellingPrice;

  for (const camp of applicableCampaigns) {
    let discount = 0;
    if (camp.discountType === 'percentage') {
      discount = (pObj.sellingPrice * camp.discountValue) / 100;
      if (camp.maxDiscountAmount && discount > camp.maxDiscountAmount) {
        discount = camp.maxDiscountAmount;
      }
    } else {
      discount = camp.discountValue;
    }

    const discountedPrice = Math.max(1, Math.round(pObj.sellingPrice - discount));
    const savings = pObj.mrp - discountedPrice;

    if (savings > maxSavings) {
      maxSavings = savings;
      bestCampaign = camp;
      calculatedCampaignPrice = discountedPrice;
    }
  }

  if (bestCampaign && calculatedCampaignPrice < pObj.sellingPrice) {
    pObj.originalSellingPrice = pObj.sellingPrice;
    pObj.sellingPrice = calculatedCampaignPrice;
    pObj.campaign = {
      id: bestCampaign._id.toString(),
      title: bestCampaign.title,
      badgeText: bestCampaign.badgeText || '⚡ FLASH DEAL',
      badgeColor: bestCampaign.badgeColor || '#14532d',
      discountType: bestCampaign.discountType,
      discountValue: bestCampaign.discountValue,
      originalSellingPrice: pObj.originalSellingPrice,
      campaignPrice: calculatedCampaignPrice,
      totalDiscountPercent: Math.round(((pObj.mrp - calculatedCampaignPrice) / pObj.mrp) * 100),
      endDate: bestCampaign.endDate,
    };
  }

  return pObj;
}

/**
 * Enriches a list of products with active campaign discounts and badges
 */
export async function enrichProductsList(products: any[]): Promise<any[]> {
  if (!products || products.length === 0) return [];
  const campaigns = await getActiveCampaigns();
  if (campaigns.length === 0) {
    return products.map((p) => (p.toObject ? p.toObject() : p));
  }
  return products.map((p) => enrichProductWithPromotion(p, campaigns));
}

/**
 * Validates a coupon code against a cart and returns the discount calculation
 */
export async function validateAndApplyCoupon(
  code: string,
  subtotal: number
): Promise<{
  isValid: boolean;
  coupon: IPromotion;
  discountAmount: number;
  finalTotal: number;
  message: string;
}> {
  if (!code || typeof code !== 'string') {
    throw new Error('Please provide a valid coupon code.');
  }

  const cleanCode = code.trim().toUpperCase();
  const now = new Date();

  const coupon = await Promotion.findOne({
    type: 'COUPON',
    code: cleanCode,
  });

  if (!coupon) {
    throw new Error(`Coupon code "${cleanCode}" is invalid.`);
  }

  if (!coupon.isActive) {
    throw new Error(`Coupon code "${cleanCode}" is currently inactive.`);
  }

  if (coupon.startDate && coupon.startDate > now) {
    throw new Error(`Coupon code "${cleanCode}" has not started yet.`);
  }

  if (coupon.endDate && coupon.endDate < now) {
    throw new Error(`Coupon code "${cleanCode}" has expired.`);
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new Error(`Coupon code "${cleanCode}" has reached its maximum redemptions.`);
  }

  if (coupon.minOrderValue && subtotal < coupon.minOrderValue) {
    throw new Error(
      `Minimum order value of ₹${coupon.minOrderValue} required for coupon "${cleanCode}". Add ₹${
        coupon.minOrderValue - subtotal
      } more to apply.`
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
      discountAmount = coupon.maxDiscountAmount;
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  // Ensure customer pays at least ₹1
  discountAmount = Math.min(discountAmount, Math.max(0, subtotal - 1));
  const finalTotal = subtotal - discountAmount;

  return {
    isValid: true,
    coupon,
    discountAmount,
    finalTotal,
    message: `Coupon "${cleanCode}" applied! You saved ₹${discountAmount}.`,
  };
}

/**
 * Atomically increments coupon usage only if usageLimit has not been exceeded.
 * Prevents concurrent race-condition redemptions.
 */
export async function redeemCouponAtomically(couponId: any): Promise<boolean> {
  const updated = await Promotion.findOneAndUpdate(
    {
      _id: couponId,
      isActive: true,
      $or: [
        { usageLimit: { $exists: false } },
        { usageLimit: null },
        { $expr: { $lt: ['$usedCount', '$usageLimit'] } },
      ],
    },
    { $inc: { usedCount: 1 } },
    { new: true }
  );
  return Boolean(updated);
}

export async function rollbackCouponRedemption(couponId: any): Promise<void> {
  if (!couponId) return;
  await Promotion.findOneAndUpdate(
    { _id: couponId, usedCount: { $gt: 0 } },
    { $inc: { usedCount: -1 } }
  );
}
