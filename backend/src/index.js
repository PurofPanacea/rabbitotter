import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import prisma from "./db.js";
import tweetRoutes from "./routes/tweets.js";
import authRoutes from "./routes/auth.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Essential Middleware
app.use(cors());
app.use(express.json());

// Auto-provision seed user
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

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/tweets", tweetRoutes);

// Base Health Check Route
app.get("/", (req, res) => {
  res.send("Twitter Engine API Node running smoothly! 𝕏");
});

// Start Server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server successfully pulsing at http://0.0.0.0:${PORT}`);
});
