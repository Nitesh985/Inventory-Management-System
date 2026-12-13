// src/seed/users.seed.ts
import mongoose from "mongoose";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcrypt";

export const USER_IDS = [
  new ObjectId("000000000000000000000100"),
  new ObjectId("000000000000000000000101"),
  new ObjectId("000000000000000000000102"),
];

export function generateTestUserId() {
  return new mongoose.Types.ObjectId(USER_IDS[0].toString());
}

export async function seedUsers() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is not set");
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();

  try {
    const users = client.db("auth").collection("user");
    const passwordHash = await bcrypt.hash("Seed@12345", 10);
    const now = new Date();

    const seedUsers = [
      { _id: USER_IDS[0], name: "Ram Thapa", email: "ram@seed.local" },
      { _id: USER_IDS[1], name: "Sita Sharma", email: "sita@seed.local" },
      { _id: USER_IDS[2], name: "Hari Adhikari", email: "hari@seed.local" },
    ];

    for (const user of seedUsers) {
      await users.updateOne(
        { _id: user._id },
        {
          $set: {
            ...user,
            passwordHash,
            activeShopId: null,
            hasCompletedTour: true,
            onBoardingCompleted: true,
            emailVerified: true,
            role: "user",
            refreshTokenHash: null,
            refreshTokenExpiresAt: null,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true },
      );
    }

    console.log(`📝 Created ${seedUsers.length} seed users (password: Seed@12345)`);
    return seedUsers.map((user) => ({ _id: user._id, ...user }));
  } finally {
    await client.close();
  }
}

export async function assignSeedUsersToShops(shops: any[]) {
  if (!process.env.MONGODB_URI || shops.length === 0) return;

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();

  try {
    const users = client.db("auth").collection("user");

    for (let i = 0; i < USER_IDS.length; i++) {
      const shop = shops[i % shops.length];
      await users.updateOne(
        { _id: USER_IDS[i] },
        {
          $set: {
            activeShopId: shop._id.toString(),
            onBoardingCompleted: true,
            updatedAt: new Date(),
          },
        },
      );
    }
  } finally {
    await client.close();
  }
}
