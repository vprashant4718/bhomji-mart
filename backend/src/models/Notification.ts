import mongoose, { Document, Schema, Model, Types } from 'mongoose';

export type NotificationType = 'NEW_ORDER' | 'LOW_STOCK' | 'ORDER_CANCELLED' | 'GENERAL' | 'ORDER_STATUS';

export interface INotification extends Document {
  recipient?: Types.ObjectId; // User specific or null for system/admin
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string; // e.g. orderId or productId
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    type: {
      type: String,
      enum: ['NEW_ORDER', 'LOW_STOCK', 'ORDER_CANCELLED', 'GENERAL', 'ORDER_STATUS'],
      default: 'GENERAL',
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    referenceId: {
      type: String,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>('Notification', notificationSchema);
