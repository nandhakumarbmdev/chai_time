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

async function seed() {
  await connectDB();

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

  // Menu items: only fill an empty menu, so edits made in the app are never overwritten
  if (await MenuItem.exists({})) {
    console.log('✅ Menu items: menu already exists, left unchanged');
  } else {
    await MenuItem.insertMany(MENU_ITEMS);
    console.log(`✅ Menu items: ${MENU_ITEMS.length} created`);
  }

  console.log('🌱 Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
