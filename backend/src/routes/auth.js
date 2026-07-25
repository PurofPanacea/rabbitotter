import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../db.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "supersecret_dev_key";

// Regex rules
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Password rule: Min 8 chars, 1 uppercase, 1 lowercase, 1 number
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

// SIGNUP ROUTE
router.post("/signup", async (req, res) => {
  try {
    let { email, username, name, password } = req.body;

    // 1. Presence check
    if (!email || !username || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // 2. Sanitize inputs
    email = email.trim().toLowerCase();
    username = username.trim();
    name = name ? name.trim() : null;

    // 3. Email validation
    if (!EMAIL_REGEX.test(email)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid email address" });
    }

    // 4. Password strength validation
    if (!PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        error:
          "Password must be at least 8 characters and include uppercase, lowercase, and a number",
      });
    }

    // 5. Check if email or username is already taken
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      const takenField = existingUser.email === email ? "Email" : "Username";
      return res.status(400).json({ error: `${takenField} is already taken` });
    }

    // 6. Hash password (salt rounds = 10)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 7. Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        name: name || username,
        password: hashedPassword,
        avatar: (name || username).charAt(0).toUpperCase(),
      },
    });

    // 8. Generate JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ error: "Internal server error during signup" });
  }
});

// LOGIN ROUTE
router.post("/login", async (req, res) => {
  try {
    let { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
      return res.status(400).json({ error: "Missing credentials" });
    }

    emailOrUsername = emailOrUsername.trim();

    // Find user by lowercase email OR exact username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: emailOrUsername.toLowerCase() },
          { username: emailOrUsername },
        ],
      },
    });

    // Unified error response to prevent account enumeration
    if (!user || !user.password) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    // Generate token
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Internal server error during login" });
  }
});

// GET /api/auth/me - Verify token and return current authenticated user
router.get("/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        avatar: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
});

export default router;
