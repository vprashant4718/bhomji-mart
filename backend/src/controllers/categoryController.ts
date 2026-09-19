import { Request, Response, NextFunction } from 'express';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { generateSlug } from '../utils/slugify.js';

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
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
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

    // Check if any products use this category
    const productCount = await Product.countDocuments({ category: id });
    if (productCount > 0) {
      res.status(400).json({
        success: false,
        message: `Cannot delete category. ${productCount} products are currently linked to it. Please reassign or delete them first.`,
      });
      return;
    }

    const category = await Category.findByIdAndDelete(id);
    if (!category) {
      res.status(404).json({
        success: false,
        message: 'Category not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
