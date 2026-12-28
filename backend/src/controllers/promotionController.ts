import { Request, Response, NextFunction } from 'express';
import { Promotion, IPromotion } from '../models/Promotion.js';
import { validateAndApplyCoupon, getActiveCampaigns } from '../services/promotionService.js';
import { escapeRegex } from '../utils/sanitize.js';

// ==========================================
// ADMIN ENDPOINTS (Require admin role)
// ==========================================

/**
 * Admin: List all promotions with search, type, and status filters
 */
export const getAdminPromotions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { type, status, search, page, limit } = req.query;
    const filter: Record<string, any> = {};

    if (type && (type === 'CAMPAIGN' || type === 'COUPON')) {
      filter.type = type;
    }

    const now = new Date();
    const andConditions: Record<string, any>[] = [];

    if (status === 'active') {
      filter.isActive = true;
      filter.startDate = { $lte: now };
      andConditions.push({
        $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }],
      });
    } else if (status === 'scheduled') {
      filter.isActive = true;
      filter.startDate = { $gt: now };
    } else if (status === 'expired') {
      filter.endDate = { $lt: now };
    } else if (status === 'paused') {
      filter.isActive = false;
    }

    if (search && String(search).trim()) {
      const term = escapeRegex(search);
      andConditions.push({
        $or: [
          { title: { $regex: term, $options: 'i' } },
          { code: { $regex: term, $options: 'i' } },
          { badgeText: { $regex: term, $options: 'i' } },
        ],
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const total = await Promotion.countDocuments(filter);

    let queryExec = Promotion.find(filter)
      .populate('targetCategories', 'name slug image icon')
      .populate('targetProducts', 'name slug sellingPrice mrp unit images')
      .sort({ createdAt: -1 });

    let pageNum = 1;
    let limitNum = total;

    if (page !== undefined || limit !== undefined) {
      pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
      const skip = (pageNum - 1) * limitNum;
      queryExec = queryExec.skip(skip).limit(limitNum);
    }

    const promotions = await queryExec;

    res.status(200).json({
      success: true,
      count: promotions.length,
      promotions,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Get single promotion by ID
 */
export const getAdminPromotionById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const promotion = await Promotion.findById(id)
      .populate('targetCategories', 'name slug image icon')
      .populate('targetProducts', 'name slug sellingPrice mrp unit images');

    if (!promotion) {
      res.status(404).json({ success: false, message: 'Promotion not found' });
      return;
    }

    res.status(200).json({ success: true, promotion });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Create a new promotional campaign or coupon code
 */
export const createAdminPromotion = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      title,
      description,
      type = 'CAMPAIGN',
      code,
      discountType,
      discountValue,
      maxDiscountAmount,
      minOrderValue = 0,
      targetType = 'CATEGORY',
      targetCategories = [],
      targetProducts = [],
      badgeText = '⚡ FLASH DEAL',
      badgeColor = '#14532d',
      startDate,
      endDate,
      usageLimit,
      isActive = true,
    } = req.body;

    if (!title || !discountType || discountValue === undefined) {
      res.status(400).json({
        success: false,
        message: 'Please provide title, discountType, and discountValue.',
      });
      return;
    }

    // If Coupon, code is required and must be unique
    let cleanCode = undefined;
    if (type === 'COUPON') {
      if (!code || !String(code).trim()) {
        res.status(400).json({
          success: false,
          message: 'Promo coupon code is required for coupons.',
        });
        return;
      }
      cleanCode = String(code).trim().toUpperCase();
      const existing = await Promotion.findOne({ type: 'COUPON', code: cleanCode });
      if (existing) {
        res.status(400).json({
          success: false,
          message: `Coupon code "${cleanCode}" already exists. Please choose a different code.`,
        });
        return;
      }
    }

    const promotion = await Promotion.create({
      title: title.trim(),
      description: description ? description.trim() : undefined,
      type,
      code: cleanCode,
      discountType,
      discountValue: Number(discountValue),
      maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
      minOrderValue: Number(minOrderValue) || 0,
      targetType,
      targetCategories,
      targetProducts,
      badgeText: badgeText.trim() || '⚡ FLASH DEAL',
      badgeColor,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : undefined,
      usageLimit: usageLimit ? Number(usageLimit) : undefined,
      isActive,
    });

    const populated = await Promotion.findById(promotion._id)
      .populate('targetCategories', 'name slug image icon')
      .populate('targetProducts', 'name slug sellingPrice mrp unit images');

    res.status(201).json({
      success: true,
      message: `${type === 'COUPON' ? 'Coupon' : 'Campaign'} created successfully!`,
      promotion: populated,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      res.status(400).json({
        success: false,
        message: 'A promotion with this code already exists.',
      });
      return;
    }
    next(error);
  }
};

/**
 * Admin: Update an existing promotion
 */
export const updateAdminPromotion = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    if (updates.code) {
      updates.code = String(updates.code).trim().toUpperCase();
      const existing = await Promotion.findOne({
        _id: { $ne: id },
        type: 'COUPON',
        code: updates.code,
      });
      if (existing) {
        res.status(400).json({
          success: false,
          message: `Coupon code "${updates.code}" is already in use by another promotion.`,
        });
        return;
      }
    }

    const promotion = await Promotion.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('targetCategories', 'name slug image icon')
      .populate('targetProducts', 'name slug sellingPrice mrp unit images');

    if (!promotion) {
      res.status(404).json({ success: false, message: 'Promotion not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Promotion updated successfully',
      promotion,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Toggle active status
 */
export const toggleAdminPromotionStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const promotion = await Promotion.findById(id);

    if (!promotion) {
      res.status(404).json({ success: false, message: 'Promotion not found' });
      return;
    }

    promotion.isActive = !promotion.isActive;
    await promotion.save();

    res.status(200).json({
      success: true,
      message: `Promotion is now ${promotion.isActive ? 'Active' : 'Paused'}`,
      isActive: promotion.isActive,
      promotion,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin: Delete promotion
 */
export const deleteAdminPromotion = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const promotion = await Promotion.findByIdAndDelete(id);

    if (!promotion) {
      res.status(404).json({ success: false, message: 'Promotion not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Promotion deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// PUBLIC CUSTOMER ENDPOINTS
// ==========================================

/**
 * Customer: Get active campaigns and promotional badges
 */
export const getActiveStorePromotions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const campaigns = await getActiveCampaigns();
    const now = new Date();
    const coupons = await Promotion.find({
      type: 'COUPON',
      isActive: true,
      startDate: { $lte: now },
      $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }],
    })
      .select('code title description discountType discountValue maxDiscountAmount minOrderValue badgeText')
      .sort({ minOrderValue: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: campaigns.length,
      campaigns,
      coupons,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Customer: Validate coupon code against subtotal
 */
export const validateCustomerCoupon = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code, subtotal } = req.body;
    if (!code) {
      res.status(400).json({ success: false, message: 'Coupon code is required' });
      return;
    }

    const subtotalNum = Number(subtotal) || 0;
    const result = await validateAndApplyCoupon(code, subtotalNum);

    res.status(200).json({
      success: true,
      message: result.message,
      coupon: {
        code: result.coupon.code,
        title: result.coupon.title,
        discountType: result.coupon.discountType,
        discountValue: result.coupon.discountValue,
      },
      discountAmount: result.discountAmount,
      finalTotal: result.finalTotal,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Invalid or expired coupon code',
    });
  }
};
