const mongoose = require('mongoose');
require('dotenv').config({ path: './.env' });

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  const Settings = mongoose.connection.collection('settings');

  const jaipurPincodes = [
    '302026', '302001', '302002', '302003', '302004', '302005', '302006',
    '302011', '302012', '302015', '302017', '302018', '302019', '302020',
    '302021', '302022', '302023', '302024', '302025', '302027', '302028',
    '302029', '302030', '302031', '302032', '302033', '302034', '302039',
    '560038', '560001', '560025', '560034', '560008', '560075', '110001', '400001'
  ];

  await Settings.updateOne(
    {},
    {
      $addToSet: { serviceablePincodes: { $each: jaipurPincodes } },
      $set: {
        storeName: 'Bhomji Mart',
        storeLogo: 'https://res.cloudinary.com/dmhxmwlnq/image/upload/v1789971207/bhomji_mart/branding/bhomji_mart_logo.png',
        address: 'Bhomji Mart, Main Market, Mahapura, Ajmer Road, Jaipur, Rajasthan 302026'
      }
    }
  );

  const updated = await Settings.findOne();
  console.log('✅ Updated Settings successfully:');
  console.log('Store Address:', updated.address);
  console.log('Serviceable Pincodes count:', updated.serviceablePincodes.length);
  console.log('Contains 302026:', updated.serviceablePincodes.includes('302026'));
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
