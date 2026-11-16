import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { Product } from '../src/models/Product.js';
import { Category } from '../src/models/Category.js';
import { Banner } from '../src/models/Banner.js';
import { DEFAULT_BANNERS } from '../src/controllers/bannerController.js';

async function initMerchandising() {
  console.log('--- Initializing Bhomji Mart Homepage Merchandising ---');
  await connectDB();

  // 1. Seed Banners if empty
  const bannerCount = await Banner.countDocuments();
  if (bannerCount === 0) {
    await Banner.insertMany(DEFAULT_BANNERS);
    console.log(`✅ Seeded ${DEFAULT_BANNERS.length} default homepage hero banners.`);
  } else {
    console.log(`ℹ️ Banners already exist: ${bannerCount} banners found.`);
  }

  // 2. Mark Everyday Essentials (Milk, Atta, Ghee, Bread, Dal, Rice)
  const stapleCats = await Category.find({
    slug: { $in: ['atta-rice-dals', 'dairy-bread-eggs', 'fruits-vegetables', 'oils-masalas'] },
  });

  const catIds = stapleCats.map((c) => c._id);

  const updatedEssentials = await Product.updateMany(
    {
      category: { $in: catIds },
      stockQuantity: { $gt: 0 },
    },
    {
      $set: { isDailyEssential: true },
    }
  );

  console.log(`✅ Updated ${updatedEssentials.modifiedCount} products as Everyday Essentials (isDailyEssential: true).`);

  // 3. Ensure popular items exist for Bestsellers shelf
  const updatedPopular = await Product.updateMany(
    {
      stockQuantity: { $gt: 20 },
      sellingPrice: { $lte: 300 },
    },
    {
      $set: { isPopular: true },
    }
  );

  console.log(`✅ Updated ${updatedPopular.modifiedCount} products as Bestsellers (isPopular: true).`);

  console.log('--- Homepage Merchandising Setup Complete ---');
  await mongoose.disconnect();
}

initMerchandising().catch((err) => {
  console.error('Error initializing merchandising:', err);
  process.exit(1);
});

