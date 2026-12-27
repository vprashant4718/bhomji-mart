import { Request, Response, NextFunction } from 'express';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { generateSlug } from '../utils/slugify.js';
import { escapeRegex } from '../utils/sanitize.js';

// Public: Get all active categories
export const getCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const categories = await Category.find({ isActive: true }).sort({
      displayOrder: 1,
      createdAt: -1,
    });
    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Get all categories (active and inactive)
export const getAdminCategories = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { page, limit, search } = req.query;
    const query: Record<string, any> = {};

    if (search && String(search).trim()) {
      query.name = { $regex: escapeRegex(search), $options: 'i' };
    }

    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 10));
      const skip = (pageNum - 1) * limitNum;

      const [categories, total] = await Promise.all([
        Category.find(query).sort({ displayOrder: 1, createdAt: -1 }).skip(skip).limit(limitNum),
        Category.countDocuments(query),
      ]);

      res.status(200).json({
        success: true,
        count: categories.length,
        categories,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          pages: Math.ceil(total / limitNum) || 1,
        },
      });
      return;
    }

    const categories = await Category.find(query).sort({ displayOrder: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
      pagination: {
        total: categories.length,
        page: 1,
        limit: categories.length,
        pages: 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Create category
export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, icon, image, description, displayOrder, isActive } = req.body;
    const slug = generateSlug(name);

    const existingCategory = await Category.findOne({ slug });
    if (existingCategory) {
      res.status(409).json({
        success: false,
        message: 'A category with this name already exists',
      });
      return;
    }

    const category = await Category.create({
      name,
      slug,
      icon,
      image,
      description,
      displayOrder: displayOrder ?? 0,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update category
export const updateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const updates: Record<string, any> = { ...req.body };
    if (name) {
      updates.slug = generateSlug(name);
    }

    const category = await Category.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!category) {
      res.status(404).json({
        success: false,
        message: 'Category not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      category,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Delete category
export const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { cascade } = req.query;

    const category = await Category.findById(id);
    if (!category) {
      res.status(404).json({
        success: false,
        message: 'Category not found',
      });
      return;
    }

    // Safely decouple or cascade linked products
    if (cascade === 'true') {
      await Product.deleteMany({ category: id });
    } else {
      await Product.updateMany({ category: id }, { $unset: { category: 1 } });
    }

    await Category.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
