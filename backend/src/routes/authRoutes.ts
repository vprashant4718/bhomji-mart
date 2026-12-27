import { Router } from 'express';
import {
  register,
  login,
  logout,
  refreshSession,
  getMe,
  updateProfile,
  changePassword,
  deleteAccount,
} from '../controllers/authController.js';
import { requestOtp, verifyOtp } from '../controllers/otpController.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  requestOtpSchema,
  verifyOtpSchema,
  changePasswordSchema,
} from '../validations/authValidation.js';

import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Mobile-First Customer OTP Authentication
router.post('/otp/request', authLimiter, validateRequest(requestOtpSchema), requestOtp);
router.post('/otp/verify', authLimiter, validateRequest(verifyOtpSchema), verifyOtp);

// Standard Email/Password Authentication (For Admin Console & API clients)
router.post('/register', authLimiter, validateRequest(registerSchema), register);
router.post('/login', authLimiter, validateRequest(loginSchema), login);
router.post('/refresh-token', refreshSession);
router.post('/logout', logout);
router.get('/session', optionalAuth, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
      ? {
          id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          phone: req.user.phone,
          role: req.user.role,
        }
      : null,
  });
});
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, validateRequest(updateProfileSchema), updateProfile);
router.put('/change-password', requireAuth, validateRequest(changePasswordSchema), changePassword);
router.delete('/account', requireAuth, deleteAccount);

export default router;
