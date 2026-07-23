import { Router } from "express";
import prisma from "../db.js";
import { verifyToken } from "../middleware/auth.js";

const router = Router();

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
      include: { author: true },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json(tweets);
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
      include: { author: true },
      orderBy: { createdAt: "desc" },
    });
    return res.status(200).json(tweets);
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

  if (!content || !content.trim()) {
    return res
      .status(400)
      .json({ error: "Tweet text content cannot be blank" });
  }

  try {
    // req.user comes from the verified JWT middleware
    const newTweet = await prisma.tweet.create({
      data: {
        content: content,
        authorId: req.user.userId,
      },
      include: { author: true },
    });

    return res.status(201).json(newTweet);
  } catch (error) {
    console.error("Create tweet error:", error);
    return res.status(500).json({ error: "Failed to broadcast tweet record" });
  }
});

// ============================================================================
// 4. TOGGLE TWEET LIKE (/api/tweets/:id/like)
// ============================================================================
router.post("/:id/like", async (req, res) => {
  const { id } = req.params;

  try {
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!existingTweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    const nextIsLiked = !existingTweet.isLiked;
    const nextLikesCount = nextIsLiked
      ? (existingTweet.likesCount || 0) + 1
      : Math.max(0, (existingTweet.likesCount || 0) - 1);

    const updatedTweet = await prisma.tweet.update({
      where: { id: id },
      data: {
        isLiked: nextIsLiked,
        likesCount: nextLikesCount,
      },
      include: { author: true },
    });

    return res.status(200).json(updatedTweet);
  } catch (error) {
    console.error("Error updating tweet like status:", error);
    return res.status(500).json({ error: "Failed to update like status" });
  }
});

// ============================================================================
// 5. TOGGLE TWEET REPOST (/api/tweets/:id/repost)
// ============================================================================
router.post("/:id/repost", async (req, res) => {
  const { id } = req.params;

  try {
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!existingTweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    const nextIsReposted = !existingTweet.isReposted;
    const nextRepostsCount = nextIsReposted
      ? (existingTweet.repostsCount || 0) + 1
      : Math.max(0, (existingTweet.repostsCount || 0) - 1);

    const updatedTweet = await prisma.tweet.update({
      where: { id: id },
      data: {
        isReposted: nextIsReposted,
        repostsCount: nextRepostsCount,
      },
      include: { author: true },
    });

    return res.status(200).json(updatedTweet);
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

  try {
    const tweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!tweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    if (tweet.authorId !== req.user.userId) {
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
