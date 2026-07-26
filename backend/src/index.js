import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import prisma from "./db.js";
import tweetRoutes from "./routes/tweets.js";
import authRoutes from "./routes/auth.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploaded images directory exists on server startup
// Step out of 'src' to target /home/danz/rabbitotter/backend/uploads
const uploadsDir = path.resolve(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Essential Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets with explicit Cross-Origin Resource Sharing (CORS) headers for images
app.use(
  "/uploads",
  express.static(uploadsDir, {
    setHeaders: (res) => {
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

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
    console.error("⚠️ Error auto-provisioning seed user:", error);
  }
}

// Mount API routes
app.use("/api/auth", authRoutes);
app.use("/api/tweets", tweetRoutes);

// Base Health Check Route
app.get("/", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Twitter Engine API Node running smoothly! 𝕏",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.stack || err);
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
  });
});

// Server Initialization and Graceful Shutdown
async function startServer() {
  await ensureSeedUser();

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Server successfully pulsing at http://0.0.0.0:${PORT}`);
    console.log(`📁 Static files serving from: ${uploadsDir}`);
  });

  const handleShutdown = async (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log("🔌 Prisma disconnected. Process exiting.");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => handleShutdown("SIGINT"));
  process.on("SIGTERM", () => handleShutdown("SIGTERM"));
}

startServer();
