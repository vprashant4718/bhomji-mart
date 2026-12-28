import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User.js';
import {
  generateToken,
  generateRefreshToken,
  verifyRefreshToken,
  sendAuthCookies,
  clearAuthCookies,
} from '../utils/jwt.js';

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, phone, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { phone }],
    });

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: existingUser.email === email.toLowerCase()
          ? 'An account with this email already exists'
          : 'An account with this phone number already exists',
      });
      return;
    }

    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'customer',
      status: 'active',
    });

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      phone: user.phone,
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      phone: user.phone,
    });

    user.refreshToken = refreshToken;
    await user.save();

    const isAdminClient = req.headers['x-client-app'] === 'admin-panel' || user.role === 'admin';
    sendAuthCookies(res, token, refreshToken, isAdminClient);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    if (user.status === 'blocked') {
      res.status(403).json({
        success: false,
        message: 'Your account is suspended. Please contact store management.',
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    const token = generateToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      phone: user.phone,
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
      phone: user.phone,
    });

    user.refreshToken = refreshToken;
    await user.save();

    const isAdminClient = req.headers['x-client-app'] === 'admin-panel' || user.role === 'admin';
    sendAuthCookies(res, token, refreshToken, isAdminClient);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refreshSession = async (req: Request, res: Response): Promise<void> => {
  const isAdminClient = req.headers['x-client-app'] === 'admin-panel';
  try {
    const rawRefreshToken =
      (isAdminClient ? req.cookies?.admin_refreshToken : req.cookies?.refreshToken) ||
      req.cookies?.refreshToken ||
      req.cookies?.admin_refreshToken ||
      req.body?.refreshToken;

    if (!rawRefreshToken) {
      res.status(401).json({
        success: false,
        message: 'No refresh token provided',
      });
      return;
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch {
      clearAuthCookies(res, isAdminClient);
      res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token. Please sign in again.',
      });
      return;
    }

    const user = await User.findById(decoded.userId).select('+refreshToken');
    if (!user || user.status === 'blocked') {
      clearAuthCookies(res, isAdminClient);
      res.status(401).json({
        success: false,
        message: 'User account not found or suspended.',
      });
      return;
    }

    // Verify stored refresh token matches (if token was recorded in DB)
    if (user.refreshToken && user.refreshToken !== rawRefreshToken) {
      clearAuthCookies(res, isAdminClient);
      res.status(401).json({
        success: false,
        message: 'Refresh token has been revoked.',
      });
      return;
    }

    // Rotate tokens
    const newAccessToken = generateToken({
      userId: user._id.toString(),
      role: decoded.role || user.role,
      email: user.email,
      phone: user.phone,
    });

    const newRefreshToken = generateRefreshToken({
      userId: user._id.toString(),
      role: decoded.role || user.role,
      email: user.email,
      phone: user.phone,
    });

    user.refreshToken = newRefreshToken;
    await user.save();

    sendAuthCookies(res, newAccessToken, newRefreshToken, isAdminClient || decoded.role === 'admin');

    res.status(200).json({
      success: true,
      token: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: decoded.role || user.role,
      },
    });
  } catch (error) {
    clearAuthCookies(res);
    res.status(401).json({
      success: false,
      message: 'Unable to refresh session. Please sign in again.',
    });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  const isAdminClient = req.headers['x-client-app'] === 'admin-panel';
  try {
    const refreshToken =
      (isAdminClient ? req.cookies?.admin_refreshToken : req.cookies?.refreshToken) ||
      req.body?.refreshToken;
    if (refreshToken) {
      try {
        const decoded = verifyRefreshToken(refreshToken);
        await User.findByIdAndUpdate(decoded.userId, { $unset: { refreshToken: 1 } });
      } catch {
        // ignore decode failure
      }
    }
  } catch {
    // ignore
  }

  clearAuthCookies(res, isAdminClient);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const getMe = async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user?._id,
      name: req.user?.name,
      email: req.user?.email,
      phone: req.user?.phone,
      role: req.user?.role,
      createdAt: req.user?.createdAt,
    },
  });
};

export const updateProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, phone } = req.body;
    const updates: Record<string, any> = {};

    if (name) updates.name = name;
    if (phone) updates.phone = phone;

    const updatedUser = await User.findByIdAndUpdate(req.user?._id, updates, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser?._id,
        name: updatedUser?.name,
        email: updatedUser?.email,
        phone: updatedUser?.phone,
        role: updatedUser?.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long',
      });
      return;
    }

    const user = await User.findById(req.user?._id).select('+password');
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(400).json({
        success: false,
        message: 'Current password does not match records',
      });
      return;
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { password } = req.body;

    if (!password) {
      res.status(400).json({
        success: false,
        message: 'Password is required to confirm account deletion',
      });
      return;
    }

    const user = await User.findById(req.user?._id).select('+password');
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(400).json({
        success: false,
        message: 'Incorrect password',
      });
      return;
    }

    await User.findByIdAndDelete(req.user?._id);
    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: 'Account deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

