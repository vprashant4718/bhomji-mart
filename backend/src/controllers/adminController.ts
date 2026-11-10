import { Request, Response, NextFunction } from 'express';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { Payment } from '../models/Payment.js';

// GET /api/admin/stats - Executive dashboard KPI telemetry
export const getDashboardStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);

    // Today's orders & revenue
    const todayOrders = await Order.find({
      createdAt: { $gte: startOfToday },
      orderStatus: { $ne: 'Cancelled' },
    });
    const todaySales = todayOrders.reduce((sum, order) => sum + (order.total || 0), 0);
    const todayOrderCount = todayOrders.length;

    // Total store revenue and orders
    const allValidOrders = await Order.find({ orderStatus: { $ne: 'Cancelled' } });
    const totalRevenue = allValidOrders.reduce((sum, order) => sum + (order.total || 0), 0);
    const totalOrdersCount = await Order.countDocuments();

    // Yesterday's orders & revenue for growth calculation
    const yesterdayOrders = await Order.find({
      createdAt: { $gte: startOfYesterday, $lt: startOfToday },
      orderStatus: { $ne: 'Cancelled' },
    });
    const yesterdaySales = yesterdayOrders.reduce((sum, order) => sum + (order.total || 0), 0);

    // Catalog & Customer stats
    const [totalProducts, lowStockProducts, totalCustomers, recentOrders] = await Promise.all([
      Product.countDocuments({ isActive: true }),
      Product.find({ stockQuantity: { $lte: 10 } })
        .populate('category', 'name')
        .limit(10),
      User.countDocuments({ role: 'customer' }),
      Order.find()
        .populate('customer', 'name email phone')
        .sort({ createdAt: -1 })
        .limit(6),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalRevenue,
        totalOrders: totalOrdersCount,
        todaySales,
        yesterdaySales,
        todayOrderCount,
        totalProducts,
        totalCustomers,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/customers - Customer directory with order metrics
export const getAdminCustomers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const customers = await User.find({ role: 'customer' })
      .select('name email phone status createdAt')
      .sort({ createdAt: -1 });

    // Aggregate orders for each customer
    const customerIds = customers.map((c) => c._id);
    const orderAggregates = await Order.aggregate([
      { $match: { customer: { $in: customerIds } } },
      {
        $group: {
          _id: '$customer',
          totalOrders: { $sum: 1 },
          totalSpent: { $sum: '$total' },
          lastOrderDate: { $max: '$createdAt' },
        },
      },
    ]);

    const orderMap = new Map();
    orderAggregates.forEach((agg) => {
      orderMap.set(String(agg._id), agg);
    });

    const enrichedCustomers = customers.map((c) => {
      const agg = orderMap.get(String(c._id)) || { totalOrders: 0, totalSpent: 0, lastOrderDate: null };
      return {
        _id: c._id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        status: c.status,
        createdAt: c.createdAt,
        totalOrders: agg.totalOrders,
        totalSpent: agg.totalSpent,
        lastOrderDate: agg.lastOrderDate,
      };
    });

    res.status(200).json({
      success: true,
      customers: enrichedCustomers,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/payments - Payment transaction audit and reconciliation
export const getAdminPayments = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, gateway } = req.query;
    const query: any = {};
    if (status) query.status = status;
    if (gateway) query.gateway = gateway;

    const payments = await Payment.find(query)
      .populate('order', 'orderNumber total orderStatus paymentMethod paymentStatus items')
      .populate('customer', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    next(error);
  }
};
