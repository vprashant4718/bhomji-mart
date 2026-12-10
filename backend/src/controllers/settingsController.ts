import { Request, Response, NextFunction } from 'express';
import { Settings } from '../models/Settings.js';
import { getStoreSettings } from '../services/orderService.js';

// Public: Get store settings and delivery rules
export const getSettings = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const settings = await getStoreSettings();
    res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    next(error);
  }
};

// Admin: Update store settings
export const updateSettings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let settings = await Settings.findOne();

    const updates = { ...req.body };

    // Align aliases between Admin Panel and Backend schema
    if (updates.deliveryFee !== undefined) {
      updates.deliveryCharge = Number(updates.deliveryFee);
    }
    if (updates.minOrderValue !== undefined) {
      updates.minimumOrderValue = Number(updates.minOrderValue);
    }

    // Clean and validate serviceable pincodes
    if (Array.isArray(updates.serviceablePincodes)) {
      updates.serviceablePincodes = Array.from(
        new Set(
          updates.serviceablePincodes
            .map((p: any) => String(p || '').trim().replace(/\D/g, ''))
            .filter((p: string) => /^\d{6}$/.test(p))
        )
      );
    }

    if (!settings) {
      settings = await Settings.create(updates);
    } else {
      Object.assign(settings, updates);
      await settings.save();
    }

    res.status(200).json({
      success: true,
      message: 'Store settings updated successfully',
      settings,
    });
  } catch (error) {
    next(error);
  }
};
