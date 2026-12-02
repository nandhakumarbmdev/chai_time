import 'dotenv/config';
import { connectDB } from '../config/db.js';
import Member from '../models/Member.js';
import MenuItem from '../models/MenuItem.js';

const MEMBERS = [
  'Nandhakumar', 'Kamalesh', 'Sudhan', 'Yeshwanth', 'Raja',
  'Bhavadharani', 'Hesham', 'Yuvaraj', 'Mukundan', 'Yaser',
  'Rithika',
];

const MENU_ITEMS = [
  { name: 'Tea', emoji: '🫖', category: 'hot', description: 'Classic masala chai', price: 20, sortOrder: 1 },
  { name: 'Ginger Tea', emoji: '🫖', category: 'hot', description: 'Tea with fresh ginger', price: 20, sortOrder: 2 },
  { name: 'Coffee', emoji: '☕', category: 'hot', description: 'Filter coffee', price: 20, sortOrder: 3 },
  { name: 'Hot Badam Milk', emoji: '🌰', category: 'hot', description: 'Warm almond milk', price: 30, sortOrder: 5 },
  { name: 'Horlicks', emoji: '🥛', category: 'hot', description: 'Hot malted milk', price: 30, sortOrder: 6 },
  { name: 'Boost', emoji: '🍫', category: 'hot', description: 'Hot chocolate malt drink', price: 30, sortOrder: 7 },
];

// Old name -> new name, so existing orders keep pointing at the same item
const RENAMES = { 'Badam Milk': 'Hot Badam Milk' };
// No longer on the menu: hidden, not deleted, so past orders still resolve
const RETIRED = ['Milk', 'Black Coffee'];

async function seed() {
  await connectDB();

  // Remove Green Tea if present
  await MenuItem.deleteMany({ name: 'Green Tea' });

  // Members
  let membersCreated = 0;
  for (const name of MEMBERS) {
    const exists = await Member.findOne({ name });
    if (!exists) {
      await Member.create({ name });
      membersCreated++;
    }
  }
  console.log(`✅ Members: ${membersCreated} created, ${MEMBERS.length - membersCreated} already existed`);

  // Menu items
  for (const [from, to] of Object.entries(RENAMES)) {
    if (!(await MenuItem.exists({ name: to }))) {
      await MenuItem.updateOne({ name: from }, { $set: { name: to } });
    }
  }
  await MenuItem.updateMany({ name: { $in: RETIRED } }, { $set: { isAvailable: false } });

  let menuCreated = 0;
  for (const item of MENU_ITEMS) {
    const res = await MenuItem.updateOne(
      { name: item.name },
      { $set: { ...item, isAvailable: true } },
      { upsert: true }
    );
    if (res.upsertedCount) menuCreated++;
  }
  console.log(`✅ Menu items: ${menuCreated} created, ${MENU_ITEMS.length - menuCreated} updated (prices loaded)`);

  console.log('🌱 Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
