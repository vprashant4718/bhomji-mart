import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { generateSlug } from '../utils/slugify.js';
import {
  enrichProductsList,
  enrichProductWithPromotion,
  getActiveCampaigns,
} from '../services/promotionService.js';

// Public: Get active products with search, category filtering & pagination
export const getProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      search,
      category,
      isPopular,
      inStock,
      sort = 'newest',
      page = '1',
      limit = '20',
    } = req.query;

    const query: Record<string, any> = { isActive: true };

    // Search by text, name, description, unit, and matching categories
    if (search) {
      const searchStr = String(search).trim();
      if (searchStr) {
        // Escape regex special chars to prevent crashes on punctuation
        const escaped = searchStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        // Look for matching categories as well
        const matchingCats = await Category.find({
          $or: [
            { name: { $regex: escaped, $options: 'i' } },
            { slug: { $regex: escaped, $options: 'i' } },
          ],
        }).select('_id');
        const catIds = matchingCats.map((c) => c._id);

        // Multi-word matching: if searching "amul milk" or "milk (1L)", match products containing the terms
        const words = searchStr.replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean);
        const wordRegexes = words.map((w) => new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));

        query.$or = [
          { name: { $regex: escaped, $options: 'i' } },
          { description: { $regex: escaped, $options: 'i' } },
          { unit: { $regex: escaped, $options: 'i' } },
          ...(words.length > 1 ? [{ $and: wordRegexes.map((r) => ({ name: r })) }] : []),
          ...(catIds.length > 0 ? [{ category: { $in: catIds } }] : []),
        ];
      }
    }

    // Filter by Category (ID or Slug)
    if (category) {
      if (mongoose.Types.ObjectId.isValid(String(category))) {
        query.category = category;
      } else {
        const catDoc = await Category.findOne({ slug: String(category) });
        if (catDoc) {
          query.category = catDoc._id;
        } else {
          res.status(200).json({
            success: true,
            products: [],
            pagination: { total: 0, page: Number(page), pages: 0 },
          });
          return;
        }
      }
    }

    // Filter by Popular
    if (isPopular === 'true') {
      query.isPopular = true;
    }

    // Filter by In Stock
    if (inStock === 'true') {
      query.stockQuantity = { $gt: 0 };
    }

    // Sorting
    let sortCriteria: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === 'price-asc') sortCriteria = { sellingPrice: 1 };
    if (sort === 'price-desc') sortCriteria = { sellingPrice: -1 };
    if (sort === 'popular') sortCriteria = { isPopular: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug icon')
        .sort(sortCriteria)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(query),
    ]);

    const enrichedProducts = await enrichProductsList(products);

    res.status(200).json({
      success: true,
      products: enrichedProducts,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Public: Get single product by ID or Slug
export const getProductByIdOrSlug = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const idOrSlug = String(req.params.idOrSlug);

    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug };

    const product = await Product.findOne(query).populate('category', 'name slug icon');

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    const campaigns = await getActiveCampaigns();
    const enrichedProduct = enrichProductWithPromotion(product, campaigns);

    res.status(200).json({
      success: true,
      product: enrichedProduct,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all products (active & inactive)
export const getAdminProducts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { search, category, lowStock, page = '1', limit = '50' } = req.query;

    const query: Record<string, any> = {};

    if (search) {
      query.name = { $regex: String(search), $options: 'i' };
    }

    if (category && mongoose.Types.ObjectId.isValid(String(category))) {
      query.category = category;
    }

    if (lowStock === 'true') {
      query.stockQuantity = { $lte: 5 };
    }

    const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(String(limit), 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Create product
export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, sellingPrice, mrp } = req.body;

    if (sellingPrice > mrp) {
      res.status(400).json({
        success: false,
        message: 'Selling price cannot be greater than MRP',
      });
      return;
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const slug = `${generateSlug(name)}-${randomSuffix}`;

    const product = await Product.create({
      ...req.body,
      slug,
    });

    const populatedProduct = await Product.findById(product._id).populate(
      'category',
      'name slug'
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: populatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update product
export const updateProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { sellingPrice, mrp, name } = req.body;

    const current = await Product.findById(id);
    if (!current) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    const effectiveMrp = mrp !== undefined ? mrp : current.mrp;
    const effectiveSelling = sellingPrice !== undefined ? sellingPrice : current.sellingPrice;

    if (effectiveSelling > effectiveMrp) {
      res.status(400).json({
        success: false,
        message: 'Selling price cannot be greater than MRP',
      });
      return;
    }

    const updates: Record<string, any> = { ...req.body };
    if (name && name !== current.name) {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      updates.slug = `${generateSlug(name)}-${randomSuffix}`;
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate('category', 'name slug');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Delete product
export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Quick update stock
export const updateStock = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { stockQuantity } = req.body;

    const product = await Product.findByIdAndUpdate(
      id,
      { stockQuantity },
      { new: true }
    ).populate('category', 'name slug');

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Stock updated successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};
