// Integration test setup with real MongoDB memory server
import { beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongod;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-key-for-testing-purposes-only-32chars';
  process.env.GEMINI_API_KEY = '';
  process.env.GOOGLE_CLIENT_ID = '';
  process.env.CORS_ORIGINS = 'http://localhost:5173';
  process.env.PORT = '5002';

  mongod = await MongoMemoryServer.create({
    binary: { version: 'latest' },
    instance: { dbName: 'legalease_test' },
  });

  const uri = mongod.getUri();
  process.env.MONGODB_URI = uri;

  await mongoose.connect(uri);
  console.log('Test MongoDB connected');
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
  console.log('Test MongoDB disconnected');
}, 30000);

beforeEach(async () => {
  // Clear all collections before each test
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterEach(() => {
  vi.clearAllMocks();
});