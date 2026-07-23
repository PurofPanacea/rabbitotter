import { Router } from "express";
import prisma from "../db.js";

const router = Router();

// ============================================================================
// 1. SEARCH TWEETS BY KEYWORD (/api/tweets/search?q=keyword)
// ============================================================================
router.get("/search", async (req, res) => {
  // Extract the query parameter 'q' from URL (e.g., /api/tweets/search?q=lol)
  const { q } = req.query;

  // Guard clause: Return 400 Bad Request if search parameter is missing or empty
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
          mode: "insensitive", // Case-insensitive matching (e.g., "LOL" matches "lol")
        },
      },
      include: { author: true }, // Join the author user record in the output
      orderBy: { createdAt: "desc" }, // Show newest tweets first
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
      include: { author: true }, // Attach author information to each tweet
      orderBy: { createdAt: "desc" }, // Sort newest to oldest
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
// 3. CREATE NEW TWEET (/api/tweets)
// ============================================================================
router.post("/", async (req, res) => {
  const { content, username } = req.body;

  // Validation: Don't allow empty or whitespace-only tweets
  if (!content || !content.trim()) {
    return res
      .status(400)
      .json({ error: "Tweet text content cannot be blank" });
  }

  try {
    // Find the author record (defaults to @danz seed user if not supplied)
    const user = await prisma.user.findUnique({
      where: { username: username || "danz" },
    });

    if (!user) {
      return res.status(404).json({ error: "Author profile record not found" });
    }

    // Insert new tweet linked to the user's ID
    const newTweet = await prisma.tweet.create({
      data: {
        content: content,
        authorId: user.id,
      },
      include: { author: true }, // Return full tweet + author object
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
  // Extract URL route parameter :id
  const { id } = req.params;

  try {
    // Step A: Read current tweet state from Neon PostgreSQL
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    // Handle non-existent ID
    if (!existingTweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    // Step B: Invert boolean state (true -> false, or false -> true)
    const nextIsLiked = !existingTweet.isLiked;

    // Step C: Adjust like count upward or downward accordingly
    const nextLikesCount = nextIsLiked
      ? (existingTweet.likesCount || 0) + 1
      : Math.max(0, (existingTweet.likesCount || 0) - 1); // Math.max prevents negative counts

    // Step D: Write updated fields back to PostgreSQL
    const updatedTweet = await prisma.tweet.update({
      where: { id: id },
      data: {
        isLiked: nextIsLiked,
        likesCount: nextLikesCount,
      },
      include: { author: true }, // Include author object for frontend state replacement
    });

    // Return the updated tweet JSON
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
    // Step A: Read current tweet state from Neon PostgreSQL
    const existingTweet = await prisma.tweet.findUnique({
      where: { id: id },
    });

    if (!existingTweet) {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    // Step B: Invert repost boolean state
    const nextIsReposted = !existingTweet.isReposted;

    // Step C: Adjust repost count upward or downward accordingly
    const nextRepostsCount = nextIsReposted
      ? (existingTweet.repostsCount || 0) + 1
      : Math.max(0, (existingTweet.repostsCount || 0) - 1);

    // Step D: Write updated fields back to PostgreSQL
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
// 6. DELETE TWEET (/api/tweets/:id)
// ============================================================================
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await prisma.tweet.delete({
      where: { id: id },
    });

    return res
      .status(200)
      .json({ message: "Tweet successfully deleted from database" });
  } catch (error) {
    console.error("Error deleting tweet:", error);

    // Prisma error code P2025: Record to delete does not exist
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Tweet record not found" });
    }

    return res.status(500).json({ error: "Failed to delete tweet record" });
  }
});

export default router;
