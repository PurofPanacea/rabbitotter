import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// Load environmental parameters
dotenv.config();

const { Pool } = pg;

const app = express();
const PORT = process.env.PORT || 5001;

// ==========================================
// 🔌 PRISMA V7 DRIVER ADAPTER INITIALIZATION
// ==========================================
// Create a native PostgreSQL connection pool directed at your Neon string
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Instantiate the official driver adapter wrapping our link channel
const adapter = new PrismaPg(pool);

// Provide the adapter layer directly to the Prisma Client constructor
const prisma = new PrismaClient({ adapter });

// Essential Middleware
app.use(cors());
app.use(express.json()); // Allows our routes to natively read JSON data bodies

// ==========================================
// 🛠️ SEED USER CHECK (Auto-provision Danz profile)
// ==========================================
async function ensureSeedUser() {
  try {
    const existingUser = await prisma.user.findFirst({
      where: { username: "danz" },
    });

    if (!existingUser) {
      await prisma.user.create({
        data: {
          email: "danz@example.com",
          username: "danz",
          name: "danz",
          avatar: "D",
        },
      });
      console.log("🌱 Seed user @danz auto-provisioned successfully!");
    }
  } catch (error) {
    console.error("Error auto-provisioning seed user:", error);
  }
}
ensureSeedUser();

// ==========================================
// 📬 API ENDPOINTS
// ==========================================

// 1. Get All Tweets (Timeline Feed)
app.get("/api/tweets", async (req, res) => {
  try {
    const tweets = await prisma.tweet.findMany({
      include: {
        author: true, // Automatically side-load the full User record profile
      },
      orderBy: {
        createdAt: "desc", // Newest tweets showing up at the top first
      },
    });
    return res.status(200).json(tweets);
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ error: "Something went wrong fetching tweets" });
  }
});

// 2. Create a New Tweet
app.post("/api/tweets", async (req, res) => {
  const { content, username } = req.body;

  if (!content || !content.trim()) {
    return res
      .status(400)
      .json({ error: "Tweet text content cannot be blank" });
  }

  try {
    // Find our active posting user profile record
    const user = await prisma.user.findUnique({
      where: { username: username || "danz" },
    });

    if (!user) {
      return res.status(404).json({ error: "Author profile record not found" });
    }

    // Insert the new Tweet record relative to that user
    const newTweet = await prisma.tweet.create({
      data: {
        content: content,
        authorId: user.id,
      },
      include: {
        author: true,
      },
    });

    return res.status(201).json(newTweet);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Failed to broadcast tweet record" });
  }
});

// 3. Delete a Tweet
app.delete("/api/tweets/:id", async (req, res) => {
  const { id } = req.params;

  try {
    // Execute the deletion query using Prisma
    await prisma.tweet.delete({
      where: {
        id: id,
      },
    });

    return res
      .status(200)
      .json({ message: "Tweet successfully deleted from database" });
  } catch (error) {
    console.error("Error deleting tweet:", error);

    // If the tweet ID doesn't exist, Prisma throws a specific error code we can catch
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    return res.status(500).json({ error: "Failed to delete tweet record" });
  }
});

// 4. Search Tweets by Content Keyword
app.get("/api/tweets/search", async (req, res) => {
  const { q } = req.query; // e.g., /api/tweets/search?q=prisma

  if (!q || !q.trim()) {
    return res
      .status(400)
      .json({ error: "Search query parameter 'q' is required" });
  }

  try {
    const tweets = await prisma.tweet.findMany({
      where: {
        content: {
          contains: q,
          mode: "insensitive", // Makes search case-insensitive
        },
      },
      include: {
        author: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json(tweets);
  } catch (error) {
    console.error("Search error:", error);
    return res.status(500).json({ error: "Failed to execute search query" });
  }
});

// Base Check Route
app.get("/", (req, res) => {
  res.send("Twitter Engine API Node running smoothly! 𝕏");
});

// Fire up listeners
app.listen(PORT, () => {
  console.log(`🚀 Server successfully pulsing at http://localhost:${PORT}`);
});
