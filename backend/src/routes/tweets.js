import { Router } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import prisma from "../db.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure local uploads directory targets the root backend directory (/home/danz/rabbitotter/backend/uploads)
const uploadsDir = path.resolve(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image and GIF files are allowed"), false);
    }
  },
});

// Middleware supporting either "image" or "media" field names from the client
const handleUpload = (req, res, next) => {
  const uploadFields = upload.fields([
    { name: "image", maxCount: 1 },
    { name: "media", maxCount: 1 },
  ]);

  uploadFields(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }

    // Standardize uploaded file to req.file for easy consumption downstream
    if (req.files) {
      if (req.files.image && req.files.image.length > 0) {
        req.file = req.files.image[0];
      } else if (req.files.media && req.files.media.length > 0) {
        req.file = req.files.media[0];
      }
    }

    next();
  });
};

const parseId = (id) => {
  return isNaN(Number(id)) ? id : Number(id);
};

const formatTweet = (tweet, currentUserId) => {
  const likesCount = tweet.likes ? tweet.likes.length : 0;
  const repostsCount = tweet.reposts ? tweet.reposts.length : 0;
  const repliesCount = tweet.replies ? tweet.replies.length : 0;

  const isLiked =
    currentUserId && tweet.likes
      ? tweet.likes.some((l) => String(l.userId) === String(currentUserId))
      : false;

  const isReposted =
    currentUserId && tweet.reposts
      ? tweet.reposts.some((r) => String(r.userId) === String(currentUserId))
      : false;

  const { likes, reposts, replies, ...tweetData } = tweet;

  return {
    ...tweetData,
    likesCount,
    repostsCount,
    repliesCount,
    isLiked,
    isReposted,
  };
};

const getUserIdFromHeader = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded.userId || decoded.id || decoded.sub || null;
    } catch (err) {
      return null;
    }
  }
  return null;
};

// ============================================================================
// 1. SEARCH TWEETS
// ============================================================================
router.get("/search", async (req, res) => {
  const { q } = req.query;
  if (!q || !q.trim()) {
    return res.status(400).json({ error: "Search query 'q' is required" });
  }

  try {
    const tweets = await prisma.tweet.findMany({
      where: {
        content: { contains: q, mode: "insensitive" },
      },
      include: { author: true, likes: true, reposts: true, replies: true },
      orderBy: { createdAt: "desc" },
    });

    const currentUserId = getUserIdFromHeader(req);
    return res
      .status(200)
      .json(tweets.map((t) => formatTweet(t, currentUserId)));
  } catch (error) {
    console.error("Search error:", error);
    return res.status(500).json({ error: "Failed to execute search query" });
  }
});

// ============================================================================
// 2. GET ALL TOP-LEVEL TWEETS FOR FEED
// ============================================================================
router.get("/", async (req, res) => {
  try {
    const tweets = await prisma.tweet.findMany({
      where: { parentId: null },
      include: { author: true, likes: true, reposts: true, replies: true },
      orderBy: { createdAt: "desc" },
    });

    const currentUserId = getUserIdFromHeader(req);
    return res
      .status(200)
      .json(tweets.map((t) => formatTweet(t, currentUserId)));
  } catch (error) {
    console.error("Fetch tweets error:", error);
    return res
      .status(500)
      .json({ error: "Something went wrong fetching tweets" });
  }
});

// ============================================================================
// 3. CREATE NEW TWEET
// ============================================================================
router.post("/", verifyToken, handleUpload, async (req, res) => {
  const { content, mediaUrl: rawMediaUrl } = req.body;
  const userId = parseId(req.user.userId || req.user.id || req.user.sub);

  let mediaUrl = rawMediaUrl || null;
  if (req.file) {
    mediaUrl = `/uploads/${req.file.filename}`;
  }

  const trimmedContent = content ? content.trim() : "";
  if (!trimmedContent && !mediaUrl) {
    return res.status(400).json({ error: "Tweet must contain text or media." });
  }

  try {
    const newTweet = await prisma.tweet.create({
      data: { content: trimmedContent || null, mediaUrl, authorId: userId },
      include: { author: true, likes: true, reposts: true, replies: true },
    });

    return res.status(201).json(formatTweet(newTweet, userId));
  } catch (error) {
    console.error("Create tweet error:", error);
    return res.status(500).json({ error: "Failed to broadcast tweet record" });
  }
});

// ============================================================================
// 4. TOGGLE LIKE
// ============================================================================
router.post("/:id/like", verifyToken, async (req, res) => {
  const tweetId = parseId(req.params.id);
  const userId = parseId(req.user.userId || req.user.id || req.user.sub);

  try {
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: tweetId },
    });
    if (!existingTweet)
      return res.status(404).json({ error: "Tweet record not found" });

    const existingLike = await prisma.like.findUnique({
      where: { userId_tweetId: { userId, tweetId } },
    });

    if (existingLike) {
      await prisma.like.delete({ where: { id: existingLike.id } });
    } else {
      await prisma.like.create({ data: { userId, tweetId } });
    }

    const updatedTweet = await prisma.tweet.findUnique({
      where: { id: tweetId },
      include: { author: true, likes: true, reposts: true, replies: true },
    });

    return res.status(200).json(formatTweet(updatedTweet, userId));
  } catch (error) {
    console.error("Error updating tweet like status:", error);
    return res.status(500).json({ error: "Failed to update like status" });
  }
});

// ============================================================================
// 5. TOGGLE REPOST
// ============================================================================
router.post("/:id/repost", verifyToken, async (req, res) => {
  const tweetId = parseId(req.params.id);
  const userId = parseId(req.user.userId || req.user.id || req.user.sub);

  try {
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: tweetId },
    });
    if (!existingTweet)
      return res.status(404).json({ error: "Tweet record not found" });

    const existingRepost = await prisma.repost.findUnique({
      where: { userId_tweetId: { userId, tweetId } },
    });

    if (existingRepost) {
      await prisma.repost.delete({ where: { id: existingRepost.id } });
    } else {
      await prisma.repost.create({ data: { userId, tweetId } });
    }

    const updatedTweet = await prisma.tweet.findUnique({
      where: { id: tweetId },
      include: { author: true, likes: true, reposts: true, replies: true },
    });

    return res.status(200).json(formatTweet(updatedTweet, userId));
  } catch (error) {
    console.error("Error updating tweet repost status:", error);
    return res.status(500).json({ error: "Failed to update repost status" });
  }
});

// ============================================================================
// 6. REPLY TO A TWEET
// ============================================================================
router.post("/:id/reply", verifyToken, handleUpload, async (req, res) => {
  const parentId = parseId(req.params.id);
  const { content, mediaUrl: rawMediaUrl } = req.body;
  const userId = parseId(req.user.userId || req.user.id || req.user.sub);

  let mediaUrl = rawMediaUrl || null;
  if (req.file) {
    mediaUrl = `/uploads/${req.file.filename}`;
  }

  const trimmedContent = content ? content.trim() : "";
  if (!trimmedContent && !mediaUrl) {
    return res
      .status(400)
      .json({ error: "Reply must contain text or media content." });
  }

  try {
    const parentTweet = await prisma.tweet.findUnique({
      where: { id: parentId },
    });
    if (!parentTweet) {
      return res.status(404).json({ error: "Parent tweet not found" });
    }

    const reply = await prisma.tweet.create({
      data: {
        content: trimmedContent || null,
        mediaUrl,
        authorId: userId,
        parentId,
      },
      include: { author: true, likes: true, reposts: true, replies: true },
    });

    return res.status(201).json(formatTweet(reply, userId));
  } catch (error) {
    console.error("Create reply error:", error);
    return res.status(500).json({ error: "Failed to post reply" });
  }
});

// ============================================================================
// 7. DELETE TWEET
// ============================================================================
router.delete("/:id", verifyToken, async (req, res) => {
  const tweetId = parseId(req.params.id);
  const userId = parseId(req.user.userId || req.user.id || req.user.sub);

  try {
    const tweet = await prisma.tweet.findUnique({ where: { id: tweetId } });
    if (!tweet)
      return res.status(404).json({ error: "Tweet record not found" });

    if (String(tweet.authorId) !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Unauthorized to delete this tweet" });
    }

    await prisma.tweet.delete({ where: { id: tweetId } });
    return res.status(200).json({ message: "Tweet deleted" });
  } catch (error) {
    console.error("Error deleting tweet:", error);
    return res.status(500).json({ error: "Failed to delete tweet record" });
  }
});

// ============================================================================
// 8. GET SINGLE TWEET WITH REPLIES (WILDCARD MATCH MUST BE LAST)
// ============================================================================
router.get("/:id", async (req, res) => {
  const tweetId = parseId(req.params.id);

  try {
    const tweet = await prisma.tweet.findUnique({
      where: { id: tweetId },
      include: {
        author: true,
        likes: true,
        reposts: true,
        replies: {
          include: { author: true, likes: true, reposts: true, replies: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!tweet) return res.status(404).json({ error: "Tweet not found" });

    const currentUserId = getUserIdFromHeader(req);
    const formattedTweet = formatTweet(tweet, currentUserId);
    const formattedReplies = tweet.replies.map((r) =>
      formatTweet(r, currentUserId),
    );

    return res
      .status(200)
      .json({ ...formattedTweet, replies: formattedReplies });
  } catch (error) {
    console.error("Fetch tweet details error:", error);
    return res.status(500).json({ error: "Failed to fetch tweet details" });
  }
});

export default router;
