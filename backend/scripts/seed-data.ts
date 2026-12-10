import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ENV } from '../src/config/env.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { User } from '../src/models/User.js';
import { Settings } from '../src/models/Settings.js';
import { Address } from '../src/models/Address.js';
import { Order } from '../src/models/Order.js';
import { Payment } from '../src/models/Payment.js';
import { Notification } from '../src/models/Notification.js';

const SEED_CATEGORIES = [
  {
    name: 'Atta, Rice & Dals',
    slug: 'atta-rice-dals',
    icon: 'grain',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80',
    description: 'Fresh chakki atta, premium basmati rice, organic pulses and lentils',
    displayOrder: 1,
    isActive: true,
  },
  {
    name: 'Dairy, Bread & Eggs',
    slug: 'dairy-bread-eggs',
    icon: 'egg_alt',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop&q=80',
    description: 'Farm fresh milk, artisanal bread, free-range eggs, butter and cheeses',
    displayOrder: 2,
    isActive: true,
  },
  {
    name: 'Fresh Fruits & Vegetables',
    slug: 'fruits-vegetables',
    icon: 'eco',
    image: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=600&auto=format&fit=crop&q=80',
    description: 'Crisp green vegetables, farm fresh seasonal fruits picked daily',
    displayOrder: 3,
    isActive: true,
  },
  {
    name: 'Oils & Masalas',
    slug: 'oils-masalas',
    icon: 'soup_kitchen',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=600&auto=format&fit=crop&q=80',
    description: 'Cold-pressed cooking oils, pure spices, whole masalas, and condiments',
    displayOrder: 4,
    isActive: true,
  },
  {
    name: 'Snacks & Munchies',
    slug: 'snacks-munchies',
    icon: 'cookie',
    image: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281699?w=600&auto=format&fit=crop&q=80',
    description: 'Crispy namkeens, premium biscuits, chocolates and evening snacks',
    displayOrder: 5,
    isActive: true,
  },
  {
    name: 'Beverages & Drinks',
    slug: 'beverages',
    icon: 'local_cafe',
    image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&auto=format&fit=crop&q=80',
    description: 'Premium teas, aromatic roast coffees, fruit juices and energy drinks',
    displayOrder: 6,
    isActive: true,
  },
  {
    name: 'Instant Food',
    slug: 'instant-food',
    icon: 'ramen_dining',
    image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=600&auto=format&fit=crop&q=80',
    description: 'Quick 2-minute noodles, ready-to-eat meals, soups and pasta',
    displayOrder: 7,
    isActive: true,
  },
  {
    name: 'Cleaning & Household',
    slug: 'household-care',
    icon: 'sanitizer',
    image: 'https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&auto=format&fit=crop&q=80',
    description: 'Detergents, surface cleaners, dishwash liquids and home hygiene',
    displayOrder: 8,
    isActive: true,
  },
];

const SEED_PRODUCTS = [
  // Staples
  {
    name: 'Aashirvaad Shudh Chakki Atta',
    slug: 'aashirvaad-shudh-chakki-atta-5kg',
    categorySlug: 'atta-rice-dals',
    images: ['https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80'],
    description: '100% whole wheat flour made from MP grain, naturally rich in dietary fiber and nutrients for soft rotis.',
    mrp: 275,
    sellingPrice: 235,
    unit: '5 kg',
    stockQuantity: 45,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Fortune Sunlite Refined Sunflower Oil',
    slug: 'fortune-sunlite-sunflower-oil-1l',
    categorySlug: 'atta-rice-dals',
    images: ['https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=80'],
    description: 'Enriched with Vitamin A & D, light and heart-healthy refined sunflower oil for everyday cooking.',
    mrp: 175,
    sellingPrice: 149,
    unit: '1 L',
    stockQuantity: 60,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'India Gate Super Basmati Rice',
    slug: 'india-gate-super-basmati-rice-1kg',
    categorySlug: 'atta-rice-dals',
    images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80'],
    description: 'Aged premium long-grain aromatic basmati rice, ideal for festive biryanis and royal pulao.',
    mrp: 195,
    sellingPrice: 165,
    unit: '1 kg',
    stockQuantity: 40,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Tata Sampann Unpolished Toor Dal',
    slug: 'tata-sampann-unpolished-toor-dal-1kg',
    categorySlug: 'atta-rice-dals',
    images: [
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80',
    ],
    description: 'Naturally nutritious unpolished toor dal retaining authentic taste and high natural protein content.',
    mrp: 215,
    sellingPrice: 182,
    unit: '1 kg',
    stockQuantity: 35,
    isActive: true,
    isPopular: false,
  },
  {
    name: 'Tata Salt Vacuum Evaporated Iodized',
    slug: 'tata-salt-vacuum-evaporated-1kg',
    categorySlug: 'atta-rice-dals',
    images: ['https://images.unsplash.com/photo-1626197031507-c17099753214?w=600&auto=format&fit=crop&q=80'],
    description: 'Desh Ka Namak. Pure vacuum evaporated iodized salt essential for proper mental development.',
    mrp: 30,
    sellingPrice: 26,
    unit: '1 kg',
    stockQuantity: 120,
    isActive: true,
    isPopular: true,
  },

  // Dairy & Breakfast
  {
    name: 'Amul Taaza Homogenised Toned Milk',
    slug: 'amul-taaza-homogenised-toned-milk-1l',
    categorySlug: 'dairy-bread-eggs',
    images: ['https://images.unsplash.com/photo-1550583724-b2692b85b150?w=600&auto=format&fit=crop&q=80'],
    description: 'Long life UHT treated pasteurised toned milk with 3.0% fat and 8.5% SNF. No boiling needed.',
    mrp: 75,
    sellingPrice: 70,
    unit: '1 L',
    stockQuantity: 80,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Amul Salted Butter Block',
    slug: 'amul-salted-butter-block-500g',
    categorySlug: 'dairy-bread-eggs',
    images: ['https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=600&auto=format&fit=crop&q=80'],
    description: 'Pure cream butter made from wholesome pasteurized milk. The taste of India.',
    mrp: 285,
    sellingPrice: 268,
    unit: '500 g',
    stockQuantity: 35,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Farm Fresh Brown Eggs',
    slug: 'farm-fresh-brown-eggs-pack-of-6',
    categorySlug: 'dairy-bread-eggs',
    images: ['https://images.unsplash.com/photo-1506976785307-8732e854ad03?w=600&auto=format&fit=crop&q=80'],
    description: 'Grain-fed healthy hen eggs packed with essential proteins and Vitamin D. Pack of 6.',
    mrp: 95,
    sellingPrice: 79,
    unit: '6 pcs',
    stockQuantity: 50,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Britannia 100% Whole Wheat Bread',
    slug: 'britannia-whole-wheat-bread-400g',
    categorySlug: 'dairy-bread-eggs',
    images: ['https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600&auto=format&fit=crop&q=80'],
    description: 'Freshly baked wholesome brown loaf packed with grain nutrition and natural dietary fiber.',
    mrp: 58,
    sellingPrice: 50,
    unit: '400 g',
    stockQuantity: 30,
    isActive: true,
    isPopular: false,
  },

  // Fresh Fruits & Vegetables
  {
    name: 'Farm Fresh Red Onions',
    slug: 'farm-fresh-red-onions-1kg',
    categorySlug: 'fruits-vegetables',
    images: ['https://images.unsplash.com/photo-1508747703725-719777637510?w=600&auto=format&fit=crop&q=80'],
    description: 'Handpicked crisp red onions from local farms, essential for daily curries and salads.',
    mrp: 48,
    sellingPrice: 38,
    unit: '1 kg',
    stockQuantity: 95,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Fresh Hybrid Red Tomatoes',
    slug: 'fresh-hybrid-red-tomatoes-1kg',
    categorySlug: 'fruits-vegetables',
    images: ['https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=600&auto=format&fit=crop&q=80'],
    description: 'Juicy, farm-ripened red hybrid tomatoes bursting with natural tang and lycopene.',
    mrp: 50,
    sellingPrice: 39,
    unit: '1 kg',
    stockQuantity: 85,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Organically Grown Fresh Potatoes',
    slug: 'organic-fresh-potatoes-1kg',
    categorySlug: 'fruits-vegetables',
    images: ['https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=600&auto=format&fit=crop&q=80'],
    description: 'Firm, clean and nutrient-rich table potatoes perfect for curries, fries, and roasts.',
    mrp: 45,
    sellingPrice: 34,
    unit: '1 kg',
    stockQuantity: 110,
    isActive: true,
    isPopular: false,
  },
  {
    name: 'Robusta Golden Bananas',
    slug: 'robusta-golden-bananas-1kg',
    categorySlug: 'fruits-vegetables',
    images: ['https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&auto=format&fit=crop&q=80'],
    description: 'Naturally ripened sweet bananas packed with instant energy and potassium. 1 kg (approx 6-7 pieces).',
    mrp: 65,
    sellingPrice: 52,
    unit: '1 kg',
    stockQuantity: 45,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Shimla Royal Gala Apples',
    slug: 'shimla-royal-gala-apples-4pcs',
    categorySlug: 'fruits-vegetables',
    images: ['https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600&auto=format&fit=crop&q=80'],
    description: 'Crisp, aromatic sweet apples grown in Himachal orchards. Pack of 4 pieces (approx 600g).',
    mrp: 190,
    sellingPrice: 155,
    unit: '4 pcs',
    stockQuantity: 35,
    isActive: true,
    isPopular: true,
  },

  // Snacks & Munchies
  {
    name: "Haldiram's Nagpur Bhujia Sev",
    slug: 'haldirams-nagpur-bhujia-sev-400g',
    categorySlug: 'snacks-munchies',
    images: ['https://images.unsplash.com/photo-1621996346565-e3d5d6281699?w=600&auto=format&fit=crop&q=80'],
    description: 'Classic spicy crispy moth bean sev flavored with select royal spices. 100% vegetarian.',
    mrp: 135,
    sellingPrice: 119,
    unit: '400 g',
    stockQuantity: 50,
    isActive: true,
    isPopular: true,
  },
  {
    name: "Lay's India's Magic Masala Potato Chips",
    slug: 'lays-indias-magic-masala-chips-90g',
    categorySlug: 'snacks-munchies',
    images: ['https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=600&auto=format&fit=crop&q=80'],
    description: 'Crispy ridge-cut potato chips coated with an irresistible blend of aromatic Indian spices.',
    mrp: 40,
    sellingPrice: 36,
    unit: '90 g',
    stockQuantity: 75,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Cadbury Dairy Milk Silk Chocolate Bar',
    slug: 'cadbury-dairy-milk-silk-150g',
    categorySlug: 'snacks-munchies',
    images: ['https://images.unsplash.com/photo-1548907040-4baa42d10919?w=600&auto=format&fit=crop&q=80'],
    description: 'Velvety smooth milk chocolate that melts seamlessly in your mouth. Pure chocolate luxury.',
    mrp: 185,
    sellingPrice: 165,
    unit: '150 g',
    stockQuantity: 45,
    isActive: true,
    isPopular: true,
  },

  // Beverages
  {
    name: 'Tata Tea Gold Premium Black Tea',
    slug: 'tata-tea-gold-premium-tea-500g',
    categorySlug: 'beverages',
    images: ['https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&auto=format&fit=crop&q=80'],
    description: 'An exquisite blend of CTC tea grains enriched with gently rolled long leaves for rich aroma.',
    mrp: 350,
    sellingPrice: 308,
    unit: '500 g',
    stockQuantity: 40,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Nescafé Classic 100% Pure Coffee Jar',
    slug: 'nescafe-classic-instant-coffee-100g',
    categorySlug: 'beverages',
    images: ['https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80'],
    description: 'Rich dark roasted Robusta and Arabica coffee beans delivering that signature awakening aroma.',
    mrp: 375,
    sellingPrice: 335,
    unit: '100 g',
    stockQuantity: 30,
    isActive: true,
    isPopular: false,
  },

  // Instant Food
  {
    name: 'Maggi 2-Minute Special Masala Noodles',
    slug: 'maggi-2-minute-special-masala-pack-of-4',
    categorySlug: 'instant-food',
    images: ['https://images.unsplash.com/photo-1612927601601-6638404737ce?w=600&auto=format&fit=crop&q=80'],
    description: 'Signature instant noodles made with 20 spices and herbs. 4-in-1 family value pack.',
    mrp: 72,
    sellingPrice: 64,
    unit: '280 g',
    stockQuantity: 90,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'McCain Crispy French Fries',
    slug: 'mccain-crispy-french-fries-420g',
    categorySlug: 'instant-food',
    images: ['https://images.unsplash.com/photo-1576107232684-1279f3908594?w=600&auto=format&fit=crop&q=80'],
    description: 'Golden crunchy potato fries, flash frozen to lock in farm-fresh flavor and crunch in 3 minutes.',
    mrp: 145,
    sellingPrice: 125,
    unit: '420 g',
    stockQuantity: 25,
    isActive: true,
    isPopular: false,
  },

  // Cleaning & Household
  {
    name: 'Surf Excel Matic Top Load Liquid Detergent',
    slug: 'surf-excel-matic-top-load-liquid-1l',
    categorySlug: 'household-care',
    images: ['https://images.unsplash.com/photo-1583947215259-38e31be8751f?w=600&auto=format&fit=crop&q=80'],
    description: 'Advanced liquid formulation designed for top-load washing machines with superior stain removal.',
    mrp: 260,
    sellingPrice: 220,
    unit: '1 L',
    stockQuantity: 35,
    isActive: true,
    isPopular: true,
  },
  {
    name: 'Vim Dishwash Gel Lemon Concentrate',
    slug: 'vim-dishwash-gel-lemon-750ml',
    categorySlug: 'household-care',
    images: ['https://images.unsplash.com/photo-1585421514738-01798e348b17?w=600&auto=format&fit=crop&q=80'],
    description: 'Power of 100 lemons packed in every spoon to eliminate tough oil and grease without residue.',
    mrp: 165,
    sellingPrice: 142,
    unit: '750 ml',
    stockQuantity: 45,
    isActive: true,
    isPopular: false,
  },
  {
    name: 'Lizol Disinfectant Surface Cleaner Citrus',
    slug: 'lizol-surface-cleaner-citrus-1l',
    categorySlug: 'household-care',
    images: ['https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?w=600&auto=format&fit=crop&q=80'],
    description: 'Kills 99.9% germs and provides 10x better cleaning than phenyl with refreshing citrus fragrance.',
    mrp: 235,
    sellingPrice: 199,
    unit: '1 L',
    stockQuantity: 30,
    isActive: true,
    isPopular: false,
  },
];

async function seedDatabase() {
  console.log('🔄 Connecting to MongoDB Atlas...');
  await mongoose.connect(ENV.MONGO_URI);
  console.log('✅ Connected to MongoDB.');

  try {
    // 1. Configure Store Settings
    console.log('\n🛠️ Configuring Store Settings...');
    const settingsPayload = {
      storeName: 'Bhomji Mart - Grocery Express',
      storePhone: '+91 98765 43210',
      storeEmail: 'support@bhomjimart.com',
      storeAddress: 'Shop No. 14, Commercial Complex, 100ft Road, Indiranagar, Bengaluru, Karnataka 560038',
      serviceablePincodes: ['560038', '560001', '560025', '560034', '560008', '560075', '110001', '400001', '302001'],
      minOrderAmount: 149,
      deliveryFee: 30,
      freeDeliveryThreshold: 499,
      deliveryTimings: '7:00 AM - 10:00 PM (Daily)',
      isAcceptingOrders: true,
    };

    const existingSettings = await Settings.findOne();
    if (existingSettings) {
      await Settings.findByIdAndUpdate(existingSettings._id, settingsPayload);
      console.log('  ✅ Updated existing store settings.');
    } else {
      await Settings.create(settingsPayload);
      console.log('  ✅ Created initial store settings.');
    }

    // 2. Users (Admin + Customers)
    console.log('\n👤 Seeding Users...');
    const hashedPassword = await bcrypt.hash('Password123!', 10);

    // Super Admin
    const adminUser = await User.findOneAndUpdate(
      { email: 'admin@grocerymart.com' },
      {
        name: 'Store Manager',
        email: 'admin@grocerymart.com',
        phone: '9876543210',
        password: hashedPassword,
        role: 'admin',
        status: 'active',
      },
      { upsert: true, new: true }
    );
    console.log('  ✅ Admin Verified: admin@grocerymart.com / Password123!');

    // Customer 1: Aarav Sharma
    const customer1 = await User.findOneAndUpdate(
      { email: 'customer@example.com' },
      {
        name: 'Aarav Sharma',
        email: 'customer@example.com',
        phone: '9876543211',
        password: hashedPassword,
        role: 'customer',
        status: 'active',
      },
      { upsert: true, new: true }
    );
    console.log('  ✅ Demo Customer Verified: customer@example.com / Password123!');

    // Customer 2: Tanmay K
    const customer2 = await User.findOneAndUpdate(
      { email: 'tanmaymk03@gmail.com' },
      {
        name: 'Tanmay K',
        email: 'tanmaymk03@gmail.com',
        phone: '9876543212',
        password: hashedPassword,
        role: 'customer',
        status: 'active',
      },
      { upsert: true, new: true }
    );
    console.log('  ✅ User Verified: tanmaymk03@gmail.com / Password123!');

    // 3. Saved Addresses
    console.log('\n📍 Seeding Saved Addresses...');
    await Address.findOneAndUpdate(
      { user: customer1._id, isDefault: true },
      {
        user: customer1._id,
        recipientName: 'Aarav Sharma',
        phone: '9876543211',
        streetAddress: 'Flat 402, Green Glen Heights, 12th Main Road, Indiranagar',
        landmark: 'Near BDA Complex',
        pincode: '560038',
        city: 'Bengaluru',
        state: 'Karnataka',
        isDefault: true,
      },
      { upsert: true }
    );

    await Address.findOneAndUpdate(
      { user: customer2._id, isDefault: true },
      {
        user: customer2._id,
        recipientName: 'Tanmay K',
        phone: '9876543212',
        streetAddress: 'House #24, 4th Cross Road, Indiranagar',
        landmark: 'Opposite Metro Station',
        pincode: '560038',
        city: 'Bengaluru',
        state: 'Karnataka',
        isDefault: true,
      },
      { upsert: true }
    );
    console.log('  ✅ Saved Addresses Seeded for customers.');

    // 4. Categories
    console.log('\n🏷️ Seeding Categories...');
    const categoryMap = new Map<string, mongoose.Types.ObjectId>();

    for (const cat of SEED_CATEGORIES) {
      const categoryDoc = await Category.findOneAndUpdate(
        { slug: cat.slug },
        { ...cat },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      categoryMap.set(cat.slug, categoryDoc._id as mongoose.Types.ObjectId);
      console.log(`  [Category] ${cat.name} (${cat.slug})`);
    }

    // 5. Products
    console.log(`\n🥦 Seeding ${SEED_PRODUCTS.length} Products...`);
    const seededProductDocs: any[] = [];

    for (const prod of SEED_PRODUCTS) {
      const categoryId = categoryMap.get(prod.categorySlug);
      if (!categoryId) continue;

      const productDoc = await Product.findOneAndUpdate(
        { slug: prod.slug },
        {
          name: prod.name,
          slug: prod.slug,
          category: categoryId,
          images: prod.images,
          description: prod.description,
          mrp: prod.mrp,
          sellingPrice: prod.sellingPrice,
          unit: prod.unit,
          stockQuantity: prod.stockQuantity,
          isActive: prod.isActive,
          isPopular: prod.isPopular,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      seededProductDocs.push(productDoc);
      console.log(`  [Product] ${prod.name} (₹${prod.sellingPrice} | Stock: ${prod.stockQuantity})`);
    }

    // 6. Orders across all SRS statuses
    console.log('\n📦 Seeding Realistic Orders across All Statuses...');
    const sampleOrdersData = [
      {
        orderNumber: 'BM-260921-1001',
        customer: customer2._id,
        items: [
          {
            product: seededProductDocs[5]._id, // Milk
            name: seededProductDocs[5].name,
            price: seededProductDocs[5].sellingPrice,
            quantity: 2,
            unit: seededProductDocs[5].unit,
            image: seededProductDocs[5].images[0],
            totalItemPrice: seededProductDocs[5].sellingPrice * 2,
          },
          {
            product: seededProductDocs[8]._id, // Bread
            name: seededProductDocs[8].name,
            price: seededProductDocs[8].sellingPrice,
            quantity: 1,
            unit: seededProductDocs[8].unit,
            image: seededProductDocs[8].images[0],
            totalItemPrice: seededProductDocs[8].sellingPrice * 1,
          },
        ],
        subtotal: seededProductDocs[5].sellingPrice * 2 + seededProductDocs[8].sellingPrice * 1,
        deliveryFee: 30,
        total: seededProductDocs[5].sellingPrice * 2 + seededProductDocs[8].sellingPrice * 1 + 30,
        orderStatus: 'Pending',
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        shippingAddress: {
          recipientName: 'Tanmay K',
          phone: '9876543212',
          streetAddress: 'House #24, 4th Cross Road, Indiranagar',
          landmark: 'Opposite Metro Station',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      {
        orderNumber: 'BM-260921-1002',
        customer: customer2._id,
        items: [
          {
            product: seededProductDocs[0]._id, // Atta
            name: seededProductDocs[0].name,
            price: seededProductDocs[0].sellingPrice,
            quantity: 1,
            unit: seededProductDocs[0].unit,
            image: seededProductDocs[0].images[0],
            totalItemPrice: seededProductDocs[0].sellingPrice * 1,
          },
          {
            product: seededProductDocs[1]._id, // Sunflower Oil
            name: seededProductDocs[1].name,
            price: seededProductDocs[1].sellingPrice,
            quantity: 2,
            unit: seededProductDocs[1].unit,
            image: seededProductDocs[1].images[0],
            totalItemPrice: seededProductDocs[1].sellingPrice * 2,
          },
        ],
        subtotal: seededProductDocs[0].sellingPrice * 1 + seededProductDocs[1].sellingPrice * 2,
        deliveryFee: 0,
        total: seededProductDocs[0].sellingPrice * 1 + seededProductDocs[1].sellingPrice * 2,
        orderStatus: 'Confirmed',
        paymentMethod: 'ONLINE',
        paymentStatus: 'Paid',
        shippingAddress: {
          recipientName: 'Tanmay K',
          phone: '9876543212',
          streetAddress: 'House #24, 4th Cross Road, Indiranagar',
          landmark: 'Opposite Metro Station',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      {
        orderNumber: 'BM-260921-1003',
        customer: customer1._id,
        items: [
          {
            product: seededProductDocs[12]._id, // Bananas
            name: seededProductDocs[12].name,
            price: seededProductDocs[12].sellingPrice,
            quantity: 2,
            unit: seededProductDocs[12].unit,
            image: seededProductDocs[12].images[0],
            totalItemPrice: seededProductDocs[12].sellingPrice * 2,
          },
          {
            product: seededProductDocs[13]._id, // Apples
            name: seededProductDocs[13].name,
            price: seededProductDocs[13].sellingPrice,
            quantity: 1,
            unit: seededProductDocs[13].unit,
            image: seededProductDocs[13].images[0],
            totalItemPrice: seededProductDocs[13].sellingPrice * 1,
          },
        ],
        subtotal: seededProductDocs[12].sellingPrice * 2 + seededProductDocs[13].sellingPrice * 1,
        deliveryFee: 30,
        total: seededProductDocs[12].sellingPrice * 2 + seededProductDocs[13].sellingPrice * 1 + 30,
        orderStatus: 'Preparing',
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        shippingAddress: {
          recipientName: 'Aarav Sharma',
          phone: '9876543211',
          streetAddress: 'Flat 402, Green Glen Heights, 12th Main Road, Indiranagar',
          landmark: 'Near BDA Complex',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      {
        orderNumber: 'BM-260921-1004',
        customer: customer2._id,
        items: [
          {
            product: seededProductDocs[19]._id, // Maggi
            name: seededProductDocs[19].name,
            price: seededProductDocs[19].sellingPrice,
            quantity: 3,
            unit: seededProductDocs[19].unit,
            image: seededProductDocs[19].images[0],
            totalItemPrice: seededProductDocs[19].sellingPrice * 3,
          },
          {
            product: seededProductDocs[15]._id, // Chips
            name: seededProductDocs[15].name,
            price: seededProductDocs[15].sellingPrice,
            quantity: 2,
            unit: seededProductDocs[15].unit,
            image: seededProductDocs[15].images[0],
            totalItemPrice: seededProductDocs[15].sellingPrice * 2,
          },
        ],
        subtotal: seededProductDocs[19].sellingPrice * 3 + seededProductDocs[15].sellingPrice * 2,
        deliveryFee: 30,
        total: seededProductDocs[19].sellingPrice * 3 + seededProductDocs[15].sellingPrice * 2 + 30,
        orderStatus: 'Out for Delivery',
        paymentMethod: 'ONLINE',
        paymentStatus: 'Paid',
        shippingAddress: {
          recipientName: 'Tanmay K',
          phone: '9876543212',
          streetAddress: 'House #24, 4th Cross Road, Indiranagar',
          landmark: 'Opposite Metro Station',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      {
        orderNumber: 'BM-260921-1005',
        customer: customer2._id,
        items: [
          {
            product: seededProductDocs[21]._id, // Surf Excel
            name: seededProductDocs[21].name,
            price: seededProductDocs[21].sellingPrice,
            quantity: 1,
            unit: seededProductDocs[21].unit,
            image: seededProductDocs[21].images[0],
            totalItemPrice: seededProductDocs[21].sellingPrice * 1,
          },
          {
            product: seededProductDocs[23]._id, // Lizol
            name: seededProductDocs[23].name,
            price: seededProductDocs[23].sellingPrice,
            quantity: 1,
            unit: seededProductDocs[23].unit,
            image: seededProductDocs[23].images[0],
            totalItemPrice: seededProductDocs[23].sellingPrice * 1,
          },
        ],
        subtotal: seededProductDocs[21].sellingPrice * 1 + seededProductDocs[23].sellingPrice * 1,
        deliveryFee: 0,
        total: seededProductDocs[21].sellingPrice * 1 + seededProductDocs[23].sellingPrice * 1,
        orderStatus: 'Delivered',
        paymentMethod: 'COD',
        paymentStatus: 'Paid',
        shippingAddress: {
          recipientName: 'Tanmay K',
          phone: '9876543212',
          streetAddress: 'House #24, 4th Cross Road, Indiranagar',
          landmark: 'Opposite Metro Station',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
      {
        orderNumber: 'BM-260921-1006',
        customer: customer1._id,
        items: [
          {
            product: seededProductDocs[7]._id, // Eggs
            name: seededProductDocs[7].name,
            price: seededProductDocs[7].sellingPrice,
            quantity: 1,
            unit: seededProductDocs[7].unit,
            image: seededProductDocs[7].images[0],
            totalItemPrice: seededProductDocs[7].sellingPrice * 1,
          },
        ],
        subtotal: seededProductDocs[7].sellingPrice * 1,
        deliveryFee: 30,
        total: seededProductDocs[7].sellingPrice * 1 + 30,
        orderStatus: 'Cancelled',
        paymentMethod: 'COD',
        paymentStatus: 'Failed',
        cancelReason: 'Customer requested cancellation due to wrong delivery address',
        shippingAddress: {
          recipientName: 'Aarav Sharma',
          phone: '9876543211',
          streetAddress: 'Flat 402, Green Glen Heights, 12th Main Road, Indiranagar',
          landmark: 'Near BDA Complex',
          pincode: '560038',
          city: 'Bengaluru',
          state: 'Karnataka',
        },
      },
    ];

    for (const orderData of sampleOrdersData) {
      const order = await Order.findOneAndUpdate(
        { orderNumber: orderData.orderNumber },
        orderData,
        { upsert: true, new: true }
      );

      // Create matching payment record
      await Payment.findOneAndUpdate(
        { order: order._id },
        {
          order: order._id,
          customer: order.customer,
          amount: order.total,
          currency: 'INR',
          gateway: order.paymentMethod === 'ONLINE' ? 'Razorpay' : 'COD',
          razorpayOrderId: order.paymentMethod === 'ONLINE' ? `order_mock_${order.orderNumber}` : undefined,
          razorpayPaymentId: order.paymentMethod === 'ONLINE' ? `pay_mock_${order.orderNumber}` : undefined,
          status: order.paymentStatus === 'Paid' ? 'Successful' : order.paymentStatus === 'Failed' ? 'Failed' : 'Pending',
        },
        { upsert: true }
      );

      console.log(`  [Order] #${order.orderNumber} - ${order.orderStatus} (₹${order.total})`);
    }

    // 7. Admin Notifications
    console.log('\n🔔 Seeding Admin Notifications...');
    const sampleNotifications = [
      {
        type: 'NEW_ORDER',
        title: 'New Order Received',
        message: 'Order #BM-260921-1001 placed for ₹199 via COD.',
        referenceId: 'BM-260921-1001',
        isRead: false,
      },
      {
        type: 'NEW_ORDER',
        title: 'Online Payment Confirmed',
        message: 'Order #BM-260921-1002 payment verified via Razorpay.',
        referenceId: 'BM-260921-1002',
        isRead: true,
      },
      {
        type: 'LOW_STOCK',
        title: 'Low Stock Alert',
        message: 'McCain Crispy French Fries has only 25 units remaining.',
        isRead: false,
      },
      {
        type: 'ORDER_CANCELLED',
        title: 'Order Cancelled',
        message: 'Order #BM-260921-1006 was cancelled. Stock restored.',
        referenceId: 'BM-260921-1006',
        isRead: true,
      },
    ];

    for (const notif of sampleNotifications) {
      await Notification.findOneAndUpdate(
        { title: notif.title, message: notif.message },
        notif,
        { upsert: true }
      );
    }
    console.log('  ✅ Admin Notifications Seeded.');

    console.log('\n======================================================');
    console.log(' 🎉 COMPREHENSIVE SEED COMPLETE!');
    console.log(' 👑 Admin:    admin@grocerymart.com / Password123!');
    console.log(' 🛒 Customer: tanmaymk03@gmail.com / Password123!');
    console.log(' 🛒 Customer: customer@example.com / Password123!');
    console.log('======================================================\n');
  } catch (err) {
    console.error('❌ Seeding failed with error:', err);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB.');
  }
}

seedDatabase();
