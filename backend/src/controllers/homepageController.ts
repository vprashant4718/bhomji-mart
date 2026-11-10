import { Request, Response, NextFunction } from 'express';
import { Banner } from '../models/Banner.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { enrichProductsList } from '../services/promotionService.js';
import { seedInitialBannersIfEmpty } from './bannerController.js';

export const getHomepageFeed = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const now = new Date();

    // Ensure default banners exist
    await seedInitialBannersIfEmpty();

    // 1. Fetch Active Banners
    const bannersPromise = Banner.find({
      isActive: true,
      $and: [
        { $or: [{ startDate: { $exists: false } }, { startDate: null }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }] },
      ],
    })
      .sort({ displayOrder: 1, createdAt: -1 })
      .lean();

    // 2. Fetch Active Categories with product counts
    const categoriesPromise = Category.find({ isActive: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    const categoryProductCountsPromise = Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    // 3. Fetch Bestsellers (isPopular: true & in-stock)
    const bestsellersPromise = Product.find({
      isActive: true,
      isPopular: true,
      stockQuantity: { $gt: 0 },
    })
      .populate('category', 'name slug icon')
      .sort({ updatedAt: -1 })
      .limit(10);

    // 4. Fetch Daily Essentials
    const dailyEssentialsPromise = Product.find({
      isActive: true,
      isDailyEssential: true,
      stockQuantity: { $gt: 0 },
    })
      .populate('category', 'name slug icon')
      .sort({ updatedAt: -1 })
      .limit(10);

    // 5. Fetch Fresh Arrivals (newest products)
    const freshArrivalsPromise = Product.find({
      isActive: true,
      stockQuantity: { $gt: 0 },
    })
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 })
      .limit(8);

    const [
      banners,
      rawCategories,
      categoryCounts,
      rawBestsellers,
      rawDailyEssentials,
      rawFreshArrivals,
    ] = await Promise.all([
      bannersPromise,
      categoriesPromise,
      categoryProductCountsPromise,
      bestsellersPromise,
      dailyEssentialsPromise,
      freshArrivalsPromise,
    ]);

    // Map category counts
    const countMap = new Map<string, number>();
    categoryCounts.forEach((c) => {
      if (c._id) {
        countMap.set(c._id.toString(), c.count);
      }
    });

    const categories = rawCategories.map((cat) => ({
      ...cat,
      productCount: countMap.get(cat._id.toString()) || 0,
    }));

    // Bestseller fallback: if less than 4 marked popular, fill with highest stock items
    let bestsellers = await enrichProductsList(rawBestsellers);
    if (bestsellers.length < 4) {
      const fallbackItems = await Product.find({
        isActive: true,
        stockQuantity: { $gt: 0 },
      })
        .populate('category', 'name slug icon')
        .sort({ isPopular: -1, stockQuantity: -1 })
        .limit(10);
      bestsellers = await enrichProductsList(fallbackItems);
    }

    // Daily Essentials fallback: if none marked isDailyEssential yet, find pantry & dairy staples
    let dailyEssentials = await enrichProductsList(rawDailyEssentials);
    if (dailyEssentials.length < 3) {
      const stapleCats = rawCategories.filter((c) =>
        ['atta-rice-dals', 'dairy-bread-eggs', 'fruits-vegetables', 'oils-masalas'].includes(c.slug)
      );
      const stapleCatIds = stapleCats.map((c) => c._id);
      const fallbackEssentials = await Product.find({
        isActive: true,
        category: { $in: stapleCatIds },
        stockQuantity: { $gt: 0 },
      })
        .populate('category', 'name slug icon')
        .sort({ isPopular: -1, createdAt: -1 })
        .limit(10);

      dailyEssentials = await enrichProductsList(fallbackEssentials);
    }

    // Fresh Arrivals enriched
    const freshArrivals = await enrichProductsList(rawFreshArrivals);

    // 6. Category Shelves: fetch up to 6 products for each category independently
    // This removes the 100-limit bug completely and ensures every shelf gets its products!
    const categoryShelvesPromises = rawCategories.map(async (cat) => {
      const catProducts = await Product.find({
        category: cat._id,
        isActive: true,
      })
        .populate('category', 'name slug icon')
        .sort({ isPopular: -1, stockQuantity: -1, createdAt: -1 })
        .limit(6);

      if (catProducts.length === 0) return null;

      const enriched = await enrichProductsList(catProducts);
      return {
        category: {
          ...cat,
          productCount: countMap.get(cat._id.toString()) || enriched.length,
        },
        products: enriched,
      };
    });

    const categoryShelvesResults = await Promise.all(categoryShelvesPromises);
    const categoryShelves = categoryShelvesResults.filter(Boolean);

    // 7. Deals & Savings: collect products with active campaign OR highest discount
    const allShelvesProducts = categoryShelves.flatMap((s: any) => s.products);
    const dealsMap = new Map<string, any>();

    // Priority 1: Campaign products
    allShelvesProducts.forEach((p: any) => {
      if (p.campaign) {
        dealsMap.set(p._id.toString(), p);
      }
    });

    // Priority 2: Products with highest discount savings (mrp > sellingPrice)
    const discountedProducts = allShelvesProducts
      .filter((p: any) => p.mrp > p.sellingPrice)
      .sort((a: any, b: any) => {
        const discA = (a.mrp - a.sellingPrice) / a.mrp;
        const discB = (b.mrp - b.sellingPrice) / b.mrp;
        return discB - discA;
      });

    discountedProducts.forEach((p: any) => {
      if (dealsMap.size < 12 && !dealsMap.has(p._id.toString())) {
        dealsMap.set(p._id.toString(), p);
      }
    });

    const deals = Array.from(dealsMap.values());

    // 8. Buy Again for authenticated user
    let buyAgain: any[] = [];
    if (req.user?._id) {
      const pastOrders = await Order.find({
        customer: req.user._id,
        orderStatus: { $ne: 'Cancelled' },
      })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();

      const orderedProductIds = new Set<string>();
      pastOrders.forEach((order) => {
        order.items?.forEach((item) => {
          if (item.product) {
            orderedProductIds.add(item.product.toString());
          }
        });
      });

      if (orderedProductIds.size > 0) {
        const boughtProducts = await Product.find({
          _id: { $in: Array.from(orderedProductIds) },
          isActive: true,
        })
          .populate('category', 'name slug icon')
          .limit(8);

        buyAgain = await enrichProductsList(boughtProducts);
      }
    }

    res.status(200).json({
      success: true,
      banners,
      categories,
      sections: {
        bestsellers,
        dailyEssentials,
        deals,
        freshArrivals,
        categoryShelves,
        buyAgain,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Customer: Buy Again dedicated endpoint
export const getBuyAgainFeed = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?._id) {
      res.status(200).json({
        success: true,
        products: [],
      });
      return;
    }

    const pastOrders = await Order.find({
      customer: req.user._id,
      orderStatus: { $ne: 'Cancelled' },
    })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();

    const orderedProductIds = new Set<string>();
    pastOrders.forEach((order) => {
      order.items?.forEach((item) => {
        if (item.product) {
          orderedProductIds.add(item.product.toString());
        }
      });
    });

    if (orderedProductIds.size === 0) {
      res.status(200).json({
        success: true,
        products: [],
      });
      return;
    }

    const boughtProducts = await Product.find({
      _id: { $in: Array.from(orderedProductIds) },
      isActive: true,
    })
      .populate('category', 'name slug icon')
      .limit(10);

    const enriched = await enrichProductsList(boughtProducts);

    res.status(200).json({
      success: true,
      products: enriched,
    });
  } catch (error) {
    next(error);
  }
};

