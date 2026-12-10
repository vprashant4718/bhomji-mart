import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGO_URI;

async function run() {
  await mongoose.connect(uri);
  const Product = mongoose.model('Product', new mongoose.Schema({ name: String, slug: String, images: [String] }, { strict: false }));
  
  // Fix Toor Dal image
  const res = await Product.updateOne(
    { slug: 'tata-sampann-unpolished-toor-dal-1kg' },
    { $set: { images: [
      'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=800&auto=format&fit=crop&q=80'
    ] } }
  );
  console.log('Updated Toor Dal image:', res);
  
  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
