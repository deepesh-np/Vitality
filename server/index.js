const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const path = require("path");
const connectDB = require("./config/db");
const { closeDB } = require("./config/db");

dotenv.config();
connectDB();

const app = express();
const isProd = process.env.NODE_ENV === "production";

// Trust Render / reverse proxy TLS termination headers (required for secure cookies)
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers (omits X-Frame-Options to remain compatible with preview iframes)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  if (isProd) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Build allowed CORS origins list (supports comma-separated CLIENT_URL + Render external URL)
const configuredOrigins = [
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",").map((s) => s.trim()) : []),
  process.env.RENDER_EXTERNAL_URL,
  ...(!isProd ? ["http://localhost:3000", "http://localhost:5173"] : []),
].filter(Boolean);

const isSameHostOrigin = (origin, req) => {
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.headers["x-forwarded-host"] || req.headers.host;
    return Boolean(reqHost && originHost === reqHost);
  } catch {
    return false;
  }
};

app.use((req, res, next) => {
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (configuredOrigins.includes(origin) || isSameHostOrigin(origin, req)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })(req, res, next);
});

// Origin verification for cookie-authenticated state-changing requests
app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) return next();
  if (!req.cookies || !req.cookies.token) return next();

  const origin = req.headers.origin;
  if (!origin) return next();
  if (configuredOrigins.includes(origin) || isSameHostOrigin(origin, req)) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Cross-origin request blocked.",
  });
});

// Simple in-memory rate limiter for sensitive endpoints (per IP window)
const createRateLimiter = ({ windowMs, max, message }) => {
  const hits = new Map();
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  if (cleanupTimer.unref) cleanupTimer.unref();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || "unknown";
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ success: false, message });
    }
    next();
  };
};

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: "Too many authentication attempts. Please try again later.",
});

const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 25,
  message: "Too many AI requests. Please slow down and try again.",
});

app.use("/api/auth", authLimiter, require("./routes/authroutes"));
app.use("/api/admin", require("./routes/adminroutes"));
app.use("/api/medicines/chat", aiLimiter);
app.use("/api/medicines", require("./routes/medicineroutes"));
app.use("/api/vendor", require("./routes/vendorroutes"));
app.use("/api/prescriptions", aiLimiter, require("./routes/prescriptionroutes"));
app.use("/api/orders", require("./routes/orderroutes"));
app.use("/api/cart", require("./routes/cartroutes"));
app.use("/api/payment", require("./routes/paymentroutes"));

// Render health check endpoint
const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    timestamp: new Date().toISOString(),
    database: dbStates[mongoose.connection.readyState] || "unknown",
  });
});

// Serve built frontend static assets with long-term caching on hashed bundles
const frontendDist = path.join(__dirname, "../frontend/dist");
app.use(
  "/assets",
  express.static(path.join(frontendDist, "assets"), {
    maxAge: "1y",
    immutable: true,
  })
);
app.use(
  express.static(frontendDist, {
    index: false,
    maxAge: "1h",
  })
);

// SPA fallback for non-API GET routes (Express 5 compatible)
app.use((req, res, next) => {
  if (req.method === "GET" && !req.path.startsWith("/api")) {
    res.setHeader("Cache-Control", "no-cache");
    return res.sendFile(path.join(frontendDist, "index.html"));
  }
  next();
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found.`,
  });
});

app.use((err, req, res, next) => {
  // Handle offline database gracefully
  if (
    err.name === "MongooseError" ||
    err.name === "MongoNetworkError" ||
    (err.message && err.message.includes("buffering timed out"))
  ) {
    console.warn("[Server] Database offline — returning graceful fallback");
    if (req.method === "GET") {
      return res.json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {});
    }
    return res.status(503).json({
      success: false,
      message: "Service temporarily unavailable (database offline)",
    });
  }

  console.error("Unhandled Error:", isProd ? err.message : err.stack);

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages.join(", ") });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({
      success: false,
      message: `${field} already exists.`,
    });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ success: false, message: "Invalid token." });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && isProd
        ? "Internal Server Error"
        : err.message || "Internal Server Error",
  });
});

const PORT = Number(process.env.PORT) || 3000;
const server = app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
  console.log(`📌 Environment: ${process.env.NODE_ENV || "development"}`);
});

// Graceful shutdown for Render zero-downtime deploys
let isShuttingDown = false;
const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`Received ${signal}. Closing server gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error("Forced shutdown after timeout.");
    process.exit(1);
  }, 10000);
  if (forceTimer.unref) forceTimer.unref();

  server.close(async () => {
    try {
      await closeDB();
      process.exit(0);
    } catch (err) {
      console.error("Error during shutdown:", err.message);
      process.exit(1);
    }
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

module.exports = app;