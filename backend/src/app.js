import path from "node:path";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import askRouter from "./routes/ask.js";
import { env } from "./config/env.js";

function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function allowedOrigins() {
  const configured = String(env.frontendOrigin || "")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);
  if (process.env.NODE_ENV !== "production") {
    configured.push(process.env.FRONTEND_ORIGIN);
  }
  return new Set(configured);
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use("/api",
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins().has(normalizeOrigin(origin))) {
        return cb(null, true);
      }
      const err = new Error("Origin not allowed by CORS");
      err.status = 403;
      return cb(err);
    },
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  }),
);
app.use(express.json({ limit: "20kb" }));

const askLimiter = rateLimit({
  windowMs: 60000,
  limit: env.rateLimitPerMin,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      status: "error",
      error: "Too many requests. Please wait a minute and try again.",
      answer: "Too many requests. Please wait a minute and try again.",
      citations: [],
      reason: "rate_limited",
    });
  },
});

app.get("/healthz", (_req, res) =>
  res.json({ ok: true, service: "haryana-sahayak-api" }),
);
app.get("/api/status", (_req, res) =>
  res.json({
    ready: Boolean(env.groqApiKey && env.pineconeApiKey),
    corpusConfigured: env.corpusConfigured,
    message:
      "Readiness checks do not prove that verified source documents have been indexed.",
  }),
);
app.use("/api/ask", askLimiter, askRouter);

// Serve the React build
const dist = path.resolve(process.cwd(), "../frontend/dist");
app.use(express.static(dist));
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) return next();
  res.sendFile(path.join(dist, "index.html"));
});

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});
app.use((err, _req, res, _next) => {
  const status = Number.isInteger(err.status) ? err.status : 500;
  console.error(err.message);
  if (status === 403) {
    return res.status(403).json({ error: "Origin not allowed by CORS" });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large" });
  }
  return res.status(status).json({ error: "Internal server error" });
});
export default app;
