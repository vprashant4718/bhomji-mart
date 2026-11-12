import { Request, Response, NextFunction } from 'express';
import { Banner, IBanner } from '../models/Banner.js';

export const DEFAULT_BANNERS = [
  {
    title: 'Fresh groceries. Delivered in 15 minutes.',
    subtitle: 'Handpicked at sunrise from regional certified organic growers right to your doorstep. Crisp greens, juicy fruits, and daily kitchen staples.',
    badgeText: '100% Certified Organic & Local Growers',
    badgeIcon: 'eco',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600&h=500&fit=crop&q=80',
    imageAlt: 'Farm fresh produce composition',
    link: '/products?category=fruits-vegetables',
    primaryCtaText: 'Shop Fresh Produce',
    primaryCtaLink: '/products?category=fruits-vegetables',
    secondaryCtaText: "Browse Today's Deals",
    secondaryCtaLink: '/products?isPopular=true',
    bgGradient: 'from-primary-container via-primary to-emerald-950',
    displayOrder: 1,
    isActive: true,
  },
  {
    title: 'Farm dairy & breads. Pure, fresh & unadulterated.',
    subtitle: 'Pure Desi Cow Milk, golden Bilona Ghee, fresh soft malai paneer, artisanal sandwich breads, and country eggs delivered every morning.',
    badgeText: 'Pure A2 Cow Milk & Sunrise Bakery',
    badgeIcon: 'egg_alt',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=1600&h=500&fit=crop&q=80',
    imageAlt: 'Fresh milk and artisanal bakery products',
    link: '/products?category=dairy-bread-eggs',
    primaryCtaText: 'Explore Dairy & Bread',
    primaryCtaLink: '/products?category=dairy-bread-eggs',
    secondaryCtaText: 'Morning Essentials',
    secondaryCtaLink: '/products?category=dairy-bread-eggs',
    bgGradient: 'from-emerald-900 via-primary to-primary-container',
    displayOrder: 2,
    isActive: true,
  },
  {
    title: 'Atta, rice & dals. Wholesale prices for your kitchen.',
    subtitle: 'Chakki-fresh whole wheat flour, aged fragrant Basmati rice, unpolished high-protein pulses, and cold-pressed cooking oils for healthy everyday cooking.',
    badgeText: 'Pantry Super Savings • Up to 25% OFF',
    badgeIcon: 'grain',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=1600&h=500&fit=crop&q=80',
    imageAlt: 'High quality grains and pulses staples',
    link: '/products?category=atta-rice-dals',
    primaryCtaText: 'Stock Your Pantry',
    primaryCtaLink: '/products?category=atta-rice-dals',
    secondaryCtaText: 'View Staples & Oils',
    secondaryCtaLink: '/products?category=oils-masalas',
    bgGradient: 'from-emerald-950 via-secondary to-primary',
    displayOrder: 3,
    isActive: true,
  },
  {
    title: 'Evening snacks & munchies. Instant cravings fulfilled.',
    subtitle: 'Artisanal cookies, roasted makhanas, imported chocolates, refreshing juices, and instant ramen ready to satisfy hunger anytime.',
    badgeText: 'Snack Station • Buy 2 Get 1 Free',
    badgeIcon: 'cookie',
    image: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281699?w=1600&h=500&fit=crop&q=80',
    imageAlt: 'Evening tea and tasty snack items',
    link: '/products?category=snacks-munchies',
    primaryCtaText: 'Grab Quick Bites',
    primaryCtaLink: '/products?category=snacks-munchies',
    secondaryCtaText: 'Beverages & Sips',
    secondaryCtaLink: '/products?category=beverages',
    bgGradient: 'from-primary via-emerald-900 to-emerald-950',
    displayOrder: 4,
    isActive: true,
  },
];

export async function seedInitialBannersIfEmpty() {
  const count = await Banner.countDocuments();
  if (count === 0) {
    await Banner.insertMany(DEFAULT_BANNERS);
  }
}

// Public: Get all active banners
export const getActiveBanners = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await seedInitialBannersIfEmpty();
    const now = new Date();
    const banners = await Banner.find({
      isActive: true,
      $and: [
        { $or: [{ startDate: { $exists: false } }, { startDate: null }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }] },
      ],
    })
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      banners,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all banners (active and inactive) with optional pagination
export const getAdminBanners = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await seedInitialBannersIfEmpty();
    const { page, limit } = req.query;

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
      const skip = (pageNum - 1) * limitNum;

      const [banners, total] = await Promise.all([
        Banner.find().sort({ displayOrder: 1, createdAt: -1 }).skip(skip).limit(limitNum),
        Banner.countDocuments(),
      ]);

      res.status(200).json({
        success: true,
        banners,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum) || 1,
        },
      });
      return;
    }

    const banners = await Banner.find().sort({ displayOrder: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      banners,
      pagination: {
        total: banners.length,
        page: 1,
        limit: banners.length,
        pages: 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get single banner by ID
export const getAdminBannerById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const banner = await Banner.findById(id);
    if (!banner) {
      res.status(404).json({ success: false, message: 'Banner not found' });
      return;
    }
    res.status(200).json({ success: true, banner });
  } catch (error) {
    next(error);
  }
};

// Admin: Create banner
export const createAdminBanner = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const bannerData = { ...req.body };
    if (bannerData.link && !bannerData.primaryCtaLink) {
      bannerData.primaryCtaLink = bannerData.link;
    } else if (bannerData.primaryCtaLink && !bannerData.link) {
      bannerData.link = bannerData.primaryCtaLink;
    }
    const banner = await Banner.create(bannerData);
    res.status(201).json({
      success: true,
      message: 'Banner created successfully',
      banner,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update banner
export const updateAdminBanner = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const bannerData = { ...req.body };
    if (bannerData.link && !bannerData.primaryCtaLink) {
      bannerData.primaryCtaLink = bannerData.link;
    } else if (bannerData.primaryCtaLink && !bannerData.link) {
      bannerData.link = bannerData.primaryCtaLink;
    }
    const banner = await Banner.findByIdAndUpdate(id, bannerData, {
      new: true,
      runValidators: true,
    });
    if (!banner) {
      res.status(404).json({ success: false, message: 'Banner not found' });
      return;
    }
    res.status(200).json({
      success: true,
      message: 'Banner updated successfully',
      banner,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Toggle banner status
export const toggleAdminBannerStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const banner = await Banner.findById(id);
    if (!banner) {
      res.status(404).json({ success: false, message: 'Banner not found' });
      return;
    }
    banner.isActive = !banner.isActive;
    await banner.save();
    res.status(200).json({
      success: true,
      message: `Banner ${banner.isActive ? 'activated' : 'deactivated'} successfully`,
      banner,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Delete banner
export const deleteAdminBanner = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const banner = await Banner.findByIdAndDelete(id);
    if (!banner) {
      res.status(404).json({ success: false, message: 'Banner not found' });
      return;
    }
    res.status(200).json({
      success: true,
      message: 'Banner deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

