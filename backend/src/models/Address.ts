import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export interface IAddress extends Document {
  user: Types.ObjectId;
  recipientName: string;
  phone: string;
  streetAddress: string;
  houseNo?: string;
  building?: string;
  locality?: string;
  landmark?: string;
  formattedAddress?: string;
  pincode: string;
  city: string;
  state: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  label?: 'Home' | 'Work' | 'Other';
  isDefault: boolean;
  isConfirmed: boolean;
  deliveryInstructions?: string;
  createdAt: Date;
  updatedAt: Date;
}

const addressSchema = new Schema<IAddress>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    houseNo: {
      type: String,
      trim: true,
      maxlength: [100, 'House / Flat number cannot exceed 100 characters'],
    },
    building: {
      type: String,
      trim: true,
      maxlength: [150, 'Building / Apartment name cannot exceed 150 characters'],
    },
    streetAddress: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
      maxlength: [300, 'Street address cannot exceed 300 characters'],
    },
    locality: {
      type: String,
      trim: true,
      maxlength: [150, 'Locality cannot exceed 150 characters'],
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: [100, 'Landmark cannot exceed 100 characters'],
    },
    formattedAddress: {
      type: String,
      trim: true,
      maxlength: [500, 'Formatted address cannot exceed 500 characters'],
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
      index: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      default: 'Jaipur',
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      default: 'Rajasthan',
    },
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    accuracy: {
      type: Number,
    },
    label: {
      type: String,
      enum: ['Home', 'Work', 'Other'],
      default: 'Home',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isConfirmed: {
      type: Boolean,
      default: true,
    },
    deliveryInstructions: {
      type: String,
      trim: true,
      maxlength: [300, 'Delivery instructions cannot exceed 300 characters'],
    },
  },
  {
    timestamps: true,
  }
);

// If marked default, unset default on previous addresses of this user
addressSchema.pre('save', async function (next) {
  if (this.isDefault) {
    await mongoose.model('Address').updateMany(
      { user: this.user, _id: { $ne: this._id } },
      { $set: { isDefault: false } }
    );
  }
  next();
});

export const Address: Model<IAddress> =
  mongoose.models.Address || mongoose.model<IAddress>('Address', addressSchema);
