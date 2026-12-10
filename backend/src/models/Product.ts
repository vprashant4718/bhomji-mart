import mongoose, { Document, Schema, Model, Types } from 'mongoose';
import { generateSlug } from '../utils/slugify.js';

export interface IProduct extends Document {
  name: string;
  slug: string;
  category: Types.ObjectId;
  images: string[];
  description?: string;
  brand?: string;
  searchKeywords?: string[];
  aliases?: string[];
  mrp: number;
  sellingPrice: number;
  unit: string; // e.g. '500g', '1kg', '1L', '1 pc'
  stockQuantity: number;
  isActive: boolean;
  isPopular: boolean;
  isDailyEssential: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
      index: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category reference is required'],
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    brand: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    searchKeywords: {
      type: [String],
      default: [],
      index: true,
    },
    aliases: {
      type: [String],
      default: [],
    },
    mrp: {
      type: Number,
      required: [true, 'MRP is required'],
      min: [0, 'MRP cannot be negative'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
      validate: {
        validator: function (this: IProduct, val: number) {
          return val <= this.mrp;
        },
        message: 'Selling price ({VALUE}) cannot be greater than MRP',
      },
    },
    unit: {
      type: String,
      required: [true, 'Product unit (e.g. 500g, 1kg, 1L) is required'],
      trim: true,
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isPopular: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDailyEssential: {
      type: Boolean,
      default: false,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound text index for search queries
productSchema.index({ name: 'text', brand: 'text', searchKeywords: 'text', description: 'text' });
productSchema.index({ isActive: 1, brand: 1 });
productSchema.index({ isActive: 1, category: 1 });
productSchema.index({ isActive: 1, isPopular: -1 });
productSchema.index({ isActive: 1, isDailyEssential: -1 });
productSchema.index({ isActive: 1, isFeatured: -1 });

productSchema.pre('validate', function (next) {
  if (this.name && (!this.slug || this.isModified('name'))) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    this.slug = `${generateSlug(this.name)}-${randomSuffix}`;
  }
  next();
});

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>('Product', productSchema);
