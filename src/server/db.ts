import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createClient() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See .env.example.");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 }) });
}

// Reuse one client while the dev server reloads files.
const globalStore = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalStore.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalStore.prisma = db;
