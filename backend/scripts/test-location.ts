import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { reverseGeocodeCoordinates } from '../src/services/reverseGeocodingService.js';
import { getStoreSettings } from '../src/services/orderService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://localhost:27017/bhomji_mart';

async function runLocationTests() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGO_URI);
  console.log('Connected!');

  const settings = await getStoreSettings();
  console.log('Store Serviceable Pincodes:', settings.serviceablePincodes);

  console.log('\n======================================================');
  console.log('BHOMJI MART — REVERSE GEOCODING & LOCATION TEST SUITE');
  console.log('======================================================\n');

  // Test Case 1: Mahapura / Ajmer Road, Jaipur coordinates
  console.log('--- Test 1: Mahapura / Ajmer Road, Jaipur (26.852, 75.678) ---');
  const res1 = await reverseGeocodeCoordinates(26.852, 75.678, 15);
  console.log('Resolved Pincode:', res1.pincode);
  console.log('Resolved Area:', res1.area);
  console.log('Formatted Address:', res1.formattedAddress);
  console.log('Provider Used:', res1.provider);
  console.log('Needs Pincode Confirmation:', res1.needsPincodeConfirmation);
  const isServ1 = settings.serviceablePincodes.includes(res1.pincode);
  console.log('Is Serviceable in Store:', isServ1 ? '✅ YES (Serviceable)' : '❌ NO');
  if (res1.pincode === '302026') {
    console.log('✅ PASS: Coordinates correctly resolved to Mahapura 302026!');
  } else {
    console.log(`⚠️ Resolved to ${res1.pincode}`);
  }

  // Test Case 2: Mansarovar, Jaipur coordinates (26.855, 75.760)
  console.log('\n--- Test 2: Mansarovar, Jaipur (26.855, 75.760) ---');
  const res2 = await reverseGeocodeCoordinates(26.855, 75.760, 25);
  console.log('Resolved Pincode:', res2.pincode);
  console.log('Resolved Area:', res2.area);
  console.log('Formatted Address:', res2.formattedAddress);
  console.log('Provider Used:', res2.provider);

  // Test Case 3: Outside Service Area (New Delhi: 28.6139, 77.2090)
  console.log('\n--- Test 3: Outside Store Radius (Connaught Place, Delhi: 28.6139, 77.2090) ---');
  const res3 = await reverseGeocodeCoordinates(28.6139, 77.2090, 10);
  console.log('Resolved Pincode:', res3.pincode);
  console.log('Resolved Area:', res3.area);
  const isServ3 = settings.serviceablePincodes.includes(res3.pincode);
  console.log('Is Serviceable in Bhomji Mart:', isServ3 ? 'YES' : '✅ NO (Correctly marked outside coverage)');

  // Test Case 4: Remote / Ocean / Null Island coordinates (0, 0)
  console.log('\n--- Test 4: Unmapped Coordinates (0, 0) ---');
  const res4 = await reverseGeocodeCoordinates(0, 0);
  console.log('Resolved Pincode:', res4.pincode || '(empty)');
  console.log('Needs Pincode Confirmation:', res4.needsPincodeConfirmation);
  console.log('Coordinates Preserved:', res4.latitude === 0 && res4.longitude === 0 ? '✅ YES' : '❌ NO');

  console.log('\n======================================================');
  console.log('ALL GEOLOCATION & SERVICEABILITY CHECKS COMPLETE');
  console.log('======================================================\n');

  await mongoose.disconnect();
  process.exit(0);
}

runLocationTests().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});

