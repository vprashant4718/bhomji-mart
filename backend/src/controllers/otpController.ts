import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Otp } from '../models/Otp.js';
import { User } from '../models/User.js';
import { sendOtpSms } from '../services/smsService.js';
import { generateToken, generateRefreshToken, sendAuthCookies } from '../utils/jwt.js';

const RESEND_COOLDOWN_SECONDS = 30;
const OTP_EXPIRY_MINUTES = 5;
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_WINDOW = 5;

/**
 * Normalizes an Indian telephone input string to 10 digits.
 * Accepts formats: +919876543210, 919876543210, 09876543210, 98765 43210
 * Returns 10 digits if valid Indian mobile (starts with 6, 7, 8, or 9), otherwise null.
 */
export function normalizeIndianPhone(rawPhone: string): string | null {
  if (!rawPhone || typeof rawPhone !== 'string') return null;

  let cleaned = rawPhone.trim().replace(/[^\d+]/g, '');

  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.substring(3);
  } else if (cleaned.startsWith('91') && cleaned.length === 12) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('0') && cleaned.length === 11) {
    cleaned = cleaned.substring(1);
  }

  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return cleaned;
  }

  return null;
}

/**
 * Initiates an OTP request for mobile number authentication.
 * Enforces per-phone cooldown and rate limits, stores secure hash, and dispatches SMS.
 */
export const requestOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { phone } = req.body;
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210).',
      });
      return;
    }

    // 1. Check existing OTP state for this phone number
    const existingOtp = await Otp.findOne({ phone: normalizedPhone });

    if (existingOtp) {
      const timeSinceLastSent = (Date.now() - existingOtp.lastSentAt.getTime()) / 1000;

      // Enforce 30-second resend cooldown
      if (timeSinceLastSent < RESEND_COOLDOWN_SECONDS) {
        const remainingCooldown = Math.ceil(RESEND_COOLDOWN_SECONDS - timeSinceLastSent);
        res.status(429).json({
          success: false,
          message: `Please wait ${remainingCooldown}s before requesting another verification code.`,
          retryAfter: remainingCooldown,
        });
        return;
      }

      // Enforce max requests limit within the window (15 minutes)
      const windowElapsed = (Date.now() - existingOtp.updatedAt.getTime()) / 1000;
      if (windowElapsed < 15 * 60 && existingOtp.requestCount >= MAX_REQUESTS_PER_WINDOW) {
        res.status(429).json({
          success: false,
          message: 'Too many OTP requests for this number. Please try again after 15 minutes.',
        });
        return;
      }
    }

    // 2. Generate cryptographically secure 6-digit OTP
    const rawOtp = crypto.randomInt(100000, 1000000).toString();

    // 3. Hash OTP before storing in database
    const salt = await bcrypt.genSalt(10);
    const otpHash = await bcrypt.hash(rawOtp, salt);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    // 4. Atomic upsert to ensure no race conditions
    await Otp.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        otpHash,
        expiresAt,
        attempts: 0,
        lastSentAt: new Date(),
        $inc: { requestCount: 1 },
      },
      { upsert: true, new: true }
    );

    // 5. Dispatch SMS via configured provider (Fast2SMS / Twilio / MSG91 / Console logger)
    const smsResult = await sendOtpSms(normalizedPhone, rawOtp);

    if (!smsResult.success) {
      res.status(500).json({
        success: false,
        message: smsResult.error || 'Failed to dispatch verification SMS. Please try again shortly.',
      });
      return;
    }

    // Production-clean generic response
    res.status(200).json({
      success: true,
      message: 'Verification code sent successfully',
      expiresIn: OTP_EXPIRY_MINUTES * 60,
      resendCooldown: RESEND_COOLDOWN_SECONDS,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verifies the 6-digit OTP and completes customer authentication.
 * Prevents replay attacks, brute-force attempts, and unauthorized admin privilege escalation.
 */
export const verifyOtp = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { phone, otp, name } = req.body;
    const normalizedPhone = normalizeIndianPhone(phone);

    if (!normalizedPhone) {
      res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit Indian mobile number.',
      });
      return;
    }

    const cleanOtp = String(otp || '').trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      res.status(400).json({
        success: false,
        message: 'Verification code must be exactly 6 digits.',
      });
      return;
    }

    // 1. Fetch OTP record
    const otpDoc = await Otp.findOne({ phone: normalizedPhone });

    if (!otpDoc) {
      res.status(400).json({
        success: false,
        message: 'Verification code has expired or was not requested. Please request a new code.',
      });
      return;
    }

    // 2. Check expiration
    if (new Date() > otpDoc.expiresAt) {
      await Otp.deleteOne({ _id: otpDoc._id });
      res.status(400).json({
        success: false,
        message: 'Verification code has expired. Please request a new code.',
      });
      return;
    }

    // 3. Check attempt limit to prevent brute force
    if (otpDoc.attempts >= MAX_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpDoc._id });
      res.status(429).json({
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new code.',
      });
      return;
    }

    // 4. Verify cryptographic hash
    const isMatch = await bcrypt.compare(cleanOtp, otpDoc.otpHash);

    if (!isMatch) {
      const updatedAttempts = otpDoc.attempts + 1;
      await Otp.updateOne({ _id: otpDoc._id }, { $inc: { attempts: 1 } });
      const remaining = MAX_ATTEMPTS - updatedAttempts;

      res.status(400).json({
        success: false,
        message: remaining > 0
          ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
          : 'Invalid verification code. Maximum attempts exceeded.',
      });
      return;
    }

    // 5. ATOMIC CONSUMPTION: Delete OTP immediately upon success to prevent replay or race conditions
    const consumed = await Otp.findOneAndDelete({ _id: otpDoc._id });
    if (!consumed) {
      res.status(400).json({
        success: false,
        message: 'Verification code has already been consumed. Please request a new code.',
      });
      return;
    }

    // 6. User Account Resolution
    let user = await User.findOne({ phone: normalizedPhone });
    let isNewUser = false;

    if (user) {
      // Check account suspension status
      if (user.status === 'blocked') {
        res.status(403).json({
          success: false,
          message: 'Your account is suspended. Please contact store management.',
        });
        return;
      }

      // Optional name update if user had default name
      if (name && typeof name === 'string' && name.trim() && user.name === 'Bhomji Shopper') {
        user.name = name.trim();
        await user.save();
      }
    } else {
      // 7. New Customer Registration
      isNewUser = true;
      user = await User.create({
        name: (name && typeof name === 'string' && name.trim()) || 'Bhomji Shopper',
        phone: normalizedPhone,
        role: 'customer',
        status: 'active',
      });
    }

    // SECURITY: Phone OTP verification strictly yields customer session privileges only.
    // If an administrator signs in via the customer storefront, their storefront session
    // is scoped to 'customer', safely preserving administrative role restrictions.
    const sessionRole: 'customer' | 'admin' = 'customer';

    // 8. Generate Access Token (1h) & Refresh Token (30d)
    const token = generateToken({
      userId: user._id.toString(),
      role: sessionRole,
      phone: user.phone,
      email: user.email,
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      role: sessionRole,
      phone: user.phone,
      email: user.email,
    });

    // Store refresh token in user document for rotation/revocation
    user.refreshToken = refreshToken;
    await user.save();

    // Set secure HTTP-only cookies
    sendAuthCookies(res, token, refreshToken);

    res.status(200).json({
      success: true,
      message: isNewUser
        ? 'Welcome to Bhomji Mart! Your account has been created.'
        : 'Logged in successfully. Welcome back!',
      token,
      refreshToken,
      isNewUser,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: sessionRole,
      },
    });
  } catch (error) {
    next(error);
  }
};
