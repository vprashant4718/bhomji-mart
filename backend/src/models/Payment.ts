import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export type PaymentLifecycleStatus =
  | 'created'
  | 'pending'
  | 'authorized'
  | 'captured'
  | 'failed'
  | 'refunded'
  // Legacy values retained for backward compatibility with existing records
  | 'Pending'
  | 'Successful'
  | 'Failed';

export interface IPayment extends Document {
  order: Types.ObjectId;
  customer: Types.ObjectId;
  amount: number;
  currency: string;
  gateway: 'Razorpay' | 'COD';
  method?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  status: PaymentLifecycleStatus;
  refundStatus?: 'none' | 'partial' | 'full';
  refundAmount?: number;
  failureReason?: string;
  paidAt?: Date;
  verifiedAt?: Date;
  lastReconciledAt?: Date;
  rawResponse?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
    },
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    gateway: {
      type: String,
      enum: ['Razorpay', 'COD'],
      required: true,
      index: true,
    },
    method: {
      type: String,
      trim: true,
    },
    razorpayOrderId: {
      type: String,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      index: true,
    },
    razorpaySignature: {
      type: String,
    },
    status: {
      type: String,
      enum: [
        'created',
        'pending',
        'authorized',
        'captured',
        'failed',
        'refunded',
        'Pending',
        'Successful',
        'Failed',
      ],
      default: 'created',
      index: true,
    },
    refundStatus: {
      type: String,
      enum: ['none', 'partial', 'full'],
      default: 'none',
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    failureReason: {
      type: String,
    },
    paidAt: {
      type: Date,
    },
    verifiedAt: {
      type: Date,
    },
    lastReconciledAt: {
      type: Date,
    },
    rawResponse: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

export const Payment: Model<IPayment> =
  mongoose.models.Payment || mongoose.model<IPayment>('Payment', paymentSchema);
