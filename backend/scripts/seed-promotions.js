import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGO_URI;

async function run() {
  await mongoose.connect(uri);

  const Category = mongoose.model('Category', new mongoose.Schema({ name: String, slug: String }, { strict: false }));
  const Promotion = mongoose.model('Promotion', new mongoose.Schema({
    title: String,
    description: String,
    type: String,
    code: String,
    discountType: String,
    discountValue: Number,
    maxDiscountAmount: Number,
    minOrderValue: Number,
    targetType: String,
    targetCategories: [mongoose.Schema.Types.ObjectId],
    targetProducts: [mongoose.Schema.Types.ObjectId],
    badgeText: String,
    badgeColor: String,
    startDate: Date,
    endDate: Date,
    usageLimit: Number,
    usedCount: Number,
    isActive: Boolean,
  }, { strict: false, timestamps: true }));

  // Find categories to target
  const dairyCat = await Category.findOne({ slug: 'dairy-bread-eggs' });
  const produceCat = await Category.findOne({ slug: 'fruits-vegetables' });
  const pantryCat = await Category.findOne({ slug: 'atta-rice-dals' });

  // Clear existing test promotions
  await Promotion.deleteMany({
    code: { $in: ['FRESH20', 'WELCOME50'] }
  });
  await Promotion.deleteMany({
    title: { $in: [
      'Morning Dairy & Breakfast Flash Deal',
      'Sunrise Fresh Veg & Fruits Super Saver',
      'Weekend Kitchen Staples Special'
    ]}
  });

  const now = new Date();
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  // 1. Category Flash Deal: Dairy & Breakfast
  if (dairyCat) {
    await Promotion.create({
      title: 'Morning Dairy & Breakfast Flash Deal',
      description: 'Flat 15% OFF across all farm-fresh milk, breads, cheeses, and butter.',
      type: 'CAMPAIGN',
      targetType: 'CATEGORY',
      targetCategories: [dairyCat._id],
      discountType: 'percentage',
      discountValue: 15,
      badgeText: '⚡ FLASH DEAL',
      badgeColor: '#14532d',
      startDate: now,
      endDate: nextMonth,
      isActive: true,
    });
    console.log('Seeded Dairy Flash Deal');
  }

  // 2. Category Super Saver: Fruits & Veg
  if (produceCat) {
    await Promotion.create({
      title: 'Sunrise Fresh Veg & Fruits Super Saver',
      description: 'Flat 20% OFF on all pesticide-free regional harvest greens and seasonal fruits.',
      type: 'CAMPAIGN',
      targetType: 'CATEGORY',
      targetCategories: [produceCat._id],
      discountType: 'percentage',
      discountValue: 20,
      badgeText: '🔥 SUPER SAVER',
      badgeColor: '#006e2f',
      startDate: now,
      endDate: nextMonth,
      isActive: true,
    });
    console.log('Seeded Produce Super Saver');
  }

  // 3. Category Weekend Special: Pantry Atta & Dals
  if (pantryCat) {
    await Promotion.create({
      title: 'Weekend Kitchen Staples Special',
      description: 'Flat ₹20 OFF on unpolished dals, premium rice, and chakki flours.',
      type: 'CAMPAIGN',
      targetType: 'CATEGORY',
      targetCategories: [pantryCat._id],
      discountType: 'flat',
      discountValue: 20,
      badgeText: '🌿 WEEKEND SPECIAL',
      badgeColor: '#00542e',
      startDate: now,
      endDate: nextMonth,
      isActive: true,
    });
    console.log('Seeded Pantry Weekend Special');
  }

  // 4. Coupon: FRESH20
  await Promotion.create({
    title: 'Flat 20% OFF on Orders over ₹299',
    description: 'Use coupon code FRESH20 at checkout for up to ₹100 instant discount.',
    type: 'COUPON',
    code: 'FRESH20',
    discountType: 'percentage',
    discountValue: 20,
    maxDiscountAmount: 100,
    minOrderValue: 299,
    badgeText: '🏷️ 20% OFF',
    startDate: now,
    endDate: nextMonth,
    usageLimit: 500,
    usedCount: 12,
    isActive: true,
  });
  console.log('Seeded Coupon: FRESH20');

  // 5. Coupon: WELCOME50
  await Promotion.create({
    title: '₹50 Flat Instant Savings on First Order',
    description: 'Get flat ₹50 discount on your grocery basket of ₹399 or more.',
    type: 'COUPON',
    code: 'WELCOME50',
    discountType: 'flat',
    discountValue: 50,
    minOrderValue: 399,
    badgeText: '💰 ₹50 OFF',
    startDate: now,
    endDate: nextMonth,
    usageLimit: 1000,
    usedCount: 45,
    isActive: true,
  });
  console.log('Seeded Coupon: WELCOME50');

  await mongoose.disconnect();
  console.log('Promotions seeded successfully!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
