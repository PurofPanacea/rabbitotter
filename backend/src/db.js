// src/db.js
import dotenv from "dotenv";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

dotenv.config();

const { Pool } = pg;

// Instantiate PostgreSQL connection pool directed at your Neon string
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Wrap connection pool in Prisma v7 driver adapter
const adapter = new PrismaPg(pool);

// Export single Prisma Client instance
const prisma = new PrismaClient({ adapter });

export default prisma;
