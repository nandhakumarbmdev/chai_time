import { z } from 'zod';
import mongoose from 'mongoose';
import MenuItem from '../models/MenuItem.js';
import { asyncHandler, httpError } from '../middleware/errorHandler.js';

const name = z.string().trim().min(1, 'Name is required').max(30, 'Name is too long');
const price = z
  .number('Price must be a number')
  .int('Price must be a whole number')
  .min(0, 'Price cannot be negative')
  .max(10000, 'Price is too high');

const createSchema = z.object({ name, price });
const updateSchema = z.object({ name: name.optional(), price: price.optional() });

function parse(schema, body) {
  const parsed = schema.safeParse(body ?? {});
  if (!parsed.success) throw httpError(parsed.error.issues[0].message, 400);
  return parsed.data;
}

const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();

const EMOJI_RULES = [
  [/badam|almond/i, '🌰'],
  [/horlicks/i, '🥛'],
  [/boost/i, '🍫'],
  [/tea|chai/i, '🫖'],
];
const emojiFor = (n) => EMOJI_RULES.find(([re]) => re.test(n))?.[1] ?? '☕';

/** Tell every open app to reload the menu and totals */
const broadcast = (req) => req.app.get('io').emit('menu:update');

/** GET /api/menu */
export const listMenu = asyncHandler(async (_req, res) => {
  const items = await MenuItem.find({ isAvailable: true }).sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, items });
});

/** POST /api/menu/unlock — the password check has already run */
export const unlockMenu = (_req, res) => res.json({ success: true });

/** POST /api/menu — add a drink; a previously deleted one with the same name is brought back */
export const createItem = asyncHandler(async (req, res) => {
  const data = parse(createSchema, req.body);
  const all = await MenuItem.find({});
  const matches = all.filter((i) => sameName(i.name, data.name));
  if (matches.some((i) => i.isAvailable)) throw httpError('That drink is already on the menu', 409);

  let item = matches[0];
  if (item) {
    Object.assign(item, data, { isAvailable: true });
    await item.save();
  } else {
    const sortOrder = Math.max(0, ...all.map((i) => i.sortOrder)) + 1;
    item = await MenuItem.create({ ...data, emoji: emojiFor(data.name), sortOrder });
  }

  broadcast(req);
  res.status(201).json({ success: true, item });
});

/** Load a drink that is still on the menu */
async function findAvailable(id) {
  const item = mongoose.isValidObjectId(id) ? await MenuItem.findById(id) : null;
  if (!item?.isAvailable) throw httpError('Menu item not found', 404);
  return item;
}

/** PATCH /api/menu/:id — change name and/or price */
export const updateItem = asyncHandler(async (req, res) => {
  const data = parse(updateSchema, req.body);
  const item = await findAvailable(req.params.id);

  if (data.name && data.name !== item.name) {
    const others = await MenuItem.find({ isAvailable: true });
    if (others.some((i) => String(i._id) !== String(item._id) && sameName(i.name, data.name))) {
      throw httpError('That drink is already on the menu', 409);
    }
    item.emoji = emojiFor(data.name);
  }

  Object.assign(item, data);
  await item.save();

  broadcast(req);
  res.json({ success: true, item });
});

/** DELETE /api/menu/:id — hide rather than remove, so existing orders and history still resolve */
export const deleteItem = asyncHandler(async (req, res) => {
  const item = await findAvailable(req.params.id);
  item.isAvailable = false;
  await item.save();

  broadcast(req);
  res.json({ success: true });
});
