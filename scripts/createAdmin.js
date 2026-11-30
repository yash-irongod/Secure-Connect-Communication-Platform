require('dotenv').config();

const bcrypt = require('bcrypt');
const { connectDatabase, getDatabase, closeDatabase } = require('../config/database');

async function createAdmin() {
  const username = process.env.ADMIN_USERNAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!username || !email || !password || password.length < 6) {
    throw new Error('Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 6 characters) in .env');
  }

  await connectDatabase();
  const users = getDatabase().collection('users');
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await users.findOne({ email: normalizedEmail });
  const usernameOwner = await users.findOne({ username: username.trim() });

  if (existing) {
    if (usernameOwner && !usernameOwner._id.equals(existing._id)) {
      throw new Error('ADMIN_USERNAME is already used by another account');
    }

    await users.updateOne(
      { _id: existing._id },
      {
        $set: {
          username: username.trim(),
          password: await bcrypt.hash(password, 12),
          role: 'admin'
        }
      }
    );
    console.log(`Admin account updated: ${normalizedEmail}`);
  } else {
    if (usernameOwner) {
      throw new Error('ADMIN_USERNAME is already used by another account');
    }

    await users.insertOne({
      username: username.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      role: 'admin',
      createdAt: new Date()
    });
    console.log(`Admin account created: ${normalizedEmail}`);
  }

  await closeDatabase();
}

createAdmin().catch(async (error) => {
  console.error(error.message);
  try {
    await closeDatabase();
  } finally {
    process.exit(1);
  }
});
