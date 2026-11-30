const { MongoClient } = require('mongodb');

let client;
let database;

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  const databaseName = process.env.DB_NAME;

  if (!uri || !databaseName) {
    throw new Error('MONGODB_URI and DB_NAME must be configured in .env');
  }

  client = new MongoClient(uri);
  await client.connect();
  database = client.db(databaseName);

  await Promise.all([
    database.collection('users').createIndex({ email: 1 }, { unique: true }),
    database.collection('users').createIndex({ username: 1 }, { unique: true }),
    database.collection('notes').createIndex({ ownerId: 1, createdAt: -1 })
  ]);

  console.log(`Connected to MongoDB database: ${databaseName}`);
  return database;
}

function getDatabase() {
  if (!database) {
    throw new Error('Database connection has not been established');
  }
  return database;
}

async function closeDatabase() {
  if (client) {
    await client.close();
  }
}

module.exports = { connectDatabase, getDatabase, closeDatabase };
