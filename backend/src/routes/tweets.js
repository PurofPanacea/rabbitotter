import { Router } from "express";
import jwt from "jsonwebtoken"; // 👈 ADD THIS IMPORT
import prisma from "../db.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

// Helper to format tweet payload with user-specific interaction states
const formatTweet = (tweet, currentUserId) => {
  const likesCount = tweet.likes ? tweet.likes.length : 0;
  const repostsCount = tweet.reposts ? tweet.reposts.length : 0;

  const isLiked =
    currentUserId && tweet.likes
      ? tweet.likes.some((l) => String(l.userId) === String(currentUserId))
      : false;

  const isReposted =
    currentUserId && tweet.reposts
      ? tweet.reposts.some((r) => String(r.userId) === String(currentUserId))
      : false;

  // Omit the raw join arrays before sending to client
  const { likes, reposts, ...tweetData } = tweet;

  return {
    ...tweetData,
    likesCount,
    repostsCount,
    isLiked,
    isReposted,
  };
};

// Helper to extract user ID from Auth Header safely
const getUserIdFromHeader = (req) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded.userId || decoded.id || decoded.sub || null;
    } catch (err) {
      // Fall back gracefully if token is expired or invalid
      return null;
    }
  }
  return null;
};

// ============================================================================
// 1. SEARCH TWEETS BY KEYWORD (/api/tweets/search?q=keyword)
// ============================================================================
router.get("/search", async (req, res) => {
  const { q } = req.query;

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
          mode: "insensitive",
        },
      },
      include: {
        author: true,
        likes: true,
        reposts: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const currentUserId = getUserIdFromHeader(req);
    const formattedTweets = tweets.map((tweet) =>
      formatTweet(tweet, currentUserId),
    );
    return res.status(200).json(formattedTweets);
  } catch (error) {
    console.error("Search error:", error);
    return res.status(500).json({ error: "Failed to execute search query" });
  }
});

// ============================================================================
// 2. GET ALL TWEETS (/api/tweets)
// ============================================================================
router.get("/", async (req, res) => {
  try {
    const tweets = await prisma.tweet.findMany({
      include: {
        author: true,
        likes: true,
        reposts: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const currentUserId = getUserIdFromHeader(req);
    const formattedTweets = tweets.map((tweet) =>
      formatTweet(tweet, currentUserId),
    );
    return res.status(200).json(formattedTweets);
  } catch (error) {
    console.error("Fetch tweets error:", error);
    return res
      .status(500)
      .json({ error: "Something went wrong fetching tweets" });
  }
});

// ============================================================================
// 3. CREATE NEW TWEET (/api/tweets) - PROTECTED
// ============================================================================
router.post("/", verifyToken, async (req, res) => {
  const { content } = req.body;
  const userId = req.user.userId || req.user.id;

  if (!content || !content.trim()) {
    return res
      .status(400)
      .json({ error: "Tweet text content cannot be blank" });
  }

  try {
    const newTweet = await prisma.tweet.create({
      data: {
        content: content.trim(),
        authorId: userId,
      },
      include: {
        author: true,
        likes: true,
        reposts: true,
      },
    });

    return res.status(201).json(formatTweet(newTweet, userId));
  } catch (error) {
    console.error("Create tweet error:", error);
    return res.status(500).json({ error: "Failed to broadcast tweet record" });
  }
});

// ============================================================================
// 4. TOGGLE TWEET LIKE (/api/tweets/:id/like) - PROTECTED
// ============================================================================
router.post("/:id/like", verifyToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId || req.user.id;

  try {
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!existingTweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    // Check if user already liked this tweet
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_tweetId: {
          userId: userId,
          tweetId: id,
        },
      },
    });

    if (existingLike) {
      // Toggle OFF: Remove like entry
      await prisma.like.delete({
        where: { id: existingLike.id },
      });
    } else {
      // Toggle ON: Create like entry
      await prisma.like.create({
        data: {
          userId: userId,
          tweetId: id,
        },
      });
    }

    // Fetch updated record with relations
    const updatedTweet = await prisma.tweet.findUnique({
      where: { id: id },
      include: {
        author: true,
        likes: true,
        reposts: true,
      },
    });

    return res.status(200).json(formatTweet(updatedTweet, userId));
  } catch (error) {
    console.error("Error updating tweet like status:", error);
    return res.status(500).json({ error: "Failed to update like status" });
  }
});

// ============================================================================
// 5. TOGGLE TWEET REPOST (/api/tweets/:id/repost) - PROTECTED
// ============================================================================
router.post("/:id/repost", verifyToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId || req.user.id;

  try {
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!existingTweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    // Check if user already reposted this tweet
    const existingRepost = await prisma.repost.findUnique({
      where: {
        userId_tweetId: {
          userId: userId,
          tweetId: id,
        },
      },
    });

    if (existingRepost) {
      // Toggle OFF: Remove repost entry
      await prisma.repost.delete({
        where: { id: existingRepost.id },
      });
    } else {
      // Toggle ON: Create repost entry
      await prisma.repost.create({
        data: {
          userId: userId,
          tweetId: id,
        },
      });
    }

    // Fetch updated record with relations
    const updatedTweet = await prisma.tweet.findUnique({
      where: { id: id },
      include: {
        author: true,
        likes: true,
        reposts: true,
      },
    });

    return res.status(200).json(formatTweet(updatedTweet, userId));
  } catch (error) {
    console.error("Error updating tweet repost status:", error);
    return res.status(500).json({ error: "Failed to update repost status" });
  }
});

// ============================================================================
// 6. DELETE TWEET (/api/tweets/:id) - PROTECTED & AUTHOR-LOCKED
// ============================================================================
router.delete("/:id", verifyToken, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId || req.user.id;

  try {
    const tweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!tweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    if (String(tweet.authorId) !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Unauthorized to delete this tweet" });
    }

    await prisma.tweet.delete({
      where: { id: id },
    });

    return res
      .status(200)
      .json({ message: "Tweet successfully deleted from database" });
  } catch (error) {
    console.error("Error deleting tweet:", error);
    return res.status(500).json({ error: "Failed to delete tweet record" });
  }
});

export default router;
