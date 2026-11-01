import { Request, Response, NextFunction } from 'express';

export const requireRole = (...allowedRoles: Array<'customer' | 'admin'>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    // Role check must satisfy both the account role and the scoped session token role
    const sessionRole = req.tokenPayload?.role || req.user.role;

    if (!allowedRoles.includes(req.user.role) || !allowedRoles.includes(sessionRole)) {
      res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to access this resource.',
      });
      return;
    }

    next();
  };
};

export const requireAdmin = requireRole('admin');
