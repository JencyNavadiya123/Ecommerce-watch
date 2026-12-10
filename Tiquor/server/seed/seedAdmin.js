// Creates (or updates) the first admin from .env. Run: npm run seed:admin
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

async function run() {
  await connectDB();
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const username = (process.env.ADMIN_USERNAME || '').toLowerCase() || undefined;
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME || 'Store Admin';
  if (!email || !password) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.');
    process.exit(1);
  }

  // Match an existing admin by email OR username so re-seeding never duplicates.
  let admin = await User.findOne({ $or: [{ email }, ...(username ? [{ username }] : [])] });
  if (admin) {
    admin.role = 'admin';
    admin.fullName = fullName;
    admin.email = email;
    admin.username = username;
    admin.password = password; // re-hashed by the pre-save hook
    admin.status = 'active';
    await admin.save();
    console.log(`[seed] Admin updated: ${username || email}`);
  } else {
    admin = await User.create({ fullName, email, username, password, role: 'admin' });
    console.log(`[seed] Admin created: ${username || email}`);
  }
  console.log(`        Log in with username "${username || email}" and the ADMIN_PASSWORD from your .env.`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
