import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ISettings extends Document {
  storeName: string;
  storeLogo?: string;
  phone: string;
  email: string;
  address: string;
  minimumOrderValue: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  serviceablePincodes: string[];
  isStoreOpen: boolean;
  supportHours: string;
  createdAt: Date;
  updatedAt: Date;
}

const settingsSchema = new Schema<ISettings>(
  {
    storeName: {
      type: String,
      required: true,
      default: 'Bhomji Mart',
      trim: true,
    },
    storeLogo: {
      type: String,
      default: 'https://res.cloudinary.com/dmhxmwlnq/image/upload/v1789971207/bhomji_mart/branding/bhomji_mart_logo.png',
      trim: true,
    },
    phone: {
      type: String,
      default: '+91 9876543210',
      trim: true,
    },
    email: {
      type: String,
      default: 'support@bhomjimart.com',
      trim: true,
    },
    address: {
      type: String,
      default: 'Main Market, Local City',
      trim: true,
    },
    minimumOrderValue: {
      type: Number,
      default: 100, // ₹100 min order
      min: 0,
    },
    deliveryCharge: {
      type: Number,
      default: 25, // ₹25 standard delivery
      min: 0,
    },
    freeDeliveryThreshold: {
      type: Number,
      default: 500, // Free delivery above ₹500
      min: 0,
    },
    serviceablePincodes: {
      type: [String],
      default: ['302001', '302002', '302003', '302004', '302015', '302020'],
    },
    isStoreOpen: {
      type: Boolean,
      default: true,
    },
    supportHours: {
      type: String,
      default: '8:00 AM - 9:00 PM',
    },
  },
  {
    timestamps: true,
  }
);

export const Settings: Model<ISettings> =
  mongoose.models.Settings || mongoose.model<ISettings>('Settings', settingsSchema);
