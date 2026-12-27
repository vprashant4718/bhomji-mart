import { Request, Response, NextFunction } from 'express';
import { Address } from '../models/Address.js';

export const getAddresses = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const addresses = await Address.find({ user: req.user?._id }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.status(200).json({
      success: true,
      count: addresses.length,
      addresses,
    });
  } catch (error) {
    next(error);
  }
};

export const createAddress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const addressCount = await Address.countDocuments({ user: req.user?._id });
    const isFirstAddress = addressCount === 0;
    const shouldBeDefault = isFirstAddress ? true : Boolean(req.body.isDefault);

    if (shouldBeDefault && !isFirstAddress) {
      await Address.updateMany(
        { user: req.user?._id },
        { $set: { isDefault: false } }
      );
    }

    const address = await Address.create({
      ...req.body,
      user: req.user?._id,
      isDefault: shouldBeDefault,
    });

    res.status(201).json({
      success: true,
      message: 'Address saved successfully',
      address,
    });
  } catch (error) {
    next(error);
  }
};

export const updateAddress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const address = await Address.findOne({ _id: id, user: req.user?._id });

    if (!address) {
      res.status(404).json({
        success: false,
        message: 'Address not found',
      });
      return;
    }

    if (req.body.isDefault) {
      await Address.updateMany(
        { user: req.user?._id, _id: { $ne: id } },
        { $set: { isDefault: false } }
      );
    }

    Object.assign(address, req.body);
    await address.save();

    res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      address,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAddress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const address = await Address.findOneAndDelete({ _id: id, user: req.user?._id });

    if (!address) {
      res.status(404).json({
        success: false,
        message: 'Address not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Address deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
