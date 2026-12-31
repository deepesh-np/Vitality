const crypto = require("crypto");
const Groq = require("groq-sdk");

const visionModels = [
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-120b",
];

const textModels = [
  "llama-4-scout-17b-16e-instruct",
  "llama-3.3-70b-versatile",
  "llama-3.1-70b-versatile",
  "llama-3.1-8b-instant",
  "llama-3.2-3b-preview",
  "llama-3.2-1b-preview",
  "llama3-70b-8192",
  "llama3-8b-8192",
  "mixtral-8x7b-32768",
  "gemma2-9b-it",
  "gemma-7b-it",
];

// Cache Groq clients & rate-limit cooldown timestamps per server-side key
const clientCache = new Map();
const keyCooldowns = new Map();
let roundRobinIndex = 0;

// Bounded in-memory response cache for identical text prompts (saves API quota)
const RESPONSE_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const RESPONSE_CACHE_MAX_ENTRIES = 200;
const responseCache = new Map();

const getConfiguredKeys = () => {
  const multi = process.env.GROQ_API_KEYS
    ? process.env.GROQ_API_KEYS.split(",")
        .map((k) => k.trim())
        .filter(Boolean)
    : [];
  const single = process.env.GROQ_API_KEY ? [process.env.GROQ_API_KEY.trim()] : [];
  return [...new Set([...multi, ...single])].filter(Boolean);
};

const getClientForKey = (apiKey) => {
  if (!clientCache.has(apiKey)) {
    clientCache.set(apiKey, new Groq({ apiKey }));
  }
  return clientCache.get(apiKey);
};

const getGroqClient = () => {
  const keys = getConfiguredKeys();
  if (keys.length === 0) return null;
  const now = Date.now();
  const activeKey = keys.find((k) => (keyCooldowns.get(k) || 0) <= now) || keys[0];
  return getClientForKey(activeKey);
};

const getOrderedActiveKeys = () => {
  const keys = getConfiguredKeys();
  if (keys.length === 0) return [];
  const now = Date.now();
  const rotated = [];
  for (let i = 0; i < keys.length; i++) {
    rotated.push(keys[(roundRobinIndex + i) % keys.length]);
  }
  roundRobinIndex = (roundRobinIndex + 1) % keys.length;
  const available = rotated.filter((k) => (keyCooldowns.get(k) || 0) <= now);
  return available.length > 0 ? available : rotated;
};

const buildCacheKey = (options) => {
  const messages = options?.messages;
  if (!Array.isArray(messages)) return null;
  // Skip caching for vision/image payloads (large base64 data)
  const hasImage = messages.some(
    (m) => Array.isArray(m.content) && m.content.some((c) => c.type === "image_url")
  );
  if (hasImage) return null;

  return crypto
    .createHash("sha256")
    .update(JSON.stringify({ messages, temperature: options.temperature ?? 0.5 }))
    .digest("hex");
};

const getCachedResponse = (cacheKey) => {
  if (!cacheKey) return null;
  const entry = responseCache.get(cacheKey);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    responseCache.delete(cacheKey);
    return null;
  }
  // Refresh LRU order
  responseCache.delete(cacheKey);
  responseCache.set(cacheKey, entry);
  return entry.value;
};

const setCachedResponse = (cacheKey, value) => {
  if (!cacheKey || !value) return;
  if (responseCache.size >= RESPONSE_CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    responseCache.delete(oldestKey);
  }
  responseCache.set(cacheKey, {
    value,
    expiresAt: Date.now() + RESPONSE_CACHE_TTL_MS,
  });
};

const isKeyQuotaOrAuthError = (error) => {
  const status = error?.status || error?.statusCode;
  if (status === 401 || status === 429) return true;
  const msg = (error?.message || "").toLowerCase();
  return msg.includes("rate limit") || msg.includes("quota") || msg.includes("invalid api key");
};

const callGroqWithFallback = async (options, models) => {
  const keys = getOrderedActiveKeys();
  if (keys.length === 0) {
    const err = new Error("AI service is not configured on this server.");
    err.statusCode = 503;
    throw err;
  }

  const cacheKey = buildCacheKey(options);
  const cached = getCachedResponse(cacheKey);
  if (cached) {
    return cached;
  }

  let lastError;
  for (let keyIdx = 0; keyIdx < keys.length; keyIdx++) {
    const apiKey = keys[keyIdx];
    const groq = getClientForKey(apiKey);

    for (const model of models) {
      try {
        console.log(`Trying Groq model: ${model} (key ${keyIdx + 1}/${keys.length})`);
        const chatCompletion = await groq.chat.completions.create({
          ...options,
          model,
        });
        setCachedResponse(cacheKey, chatCompletion);
        return chatCompletion;
      } catch (error) {
        lastError = error;
        if (isKeyQuotaOrAuthError(error)) {
          const status = error?.status || error?.statusCode;
          // Cool down exhausted/invalid keys so subsequent requests use healthy keys immediately
          const cooldownMs = status === 401 ? 10 * 60 * 1000 : 60 * 1000;
          keyCooldowns.set(apiKey, Date.now() + cooldownMs);
          console.warn(
            `Groq key ${keyIdx + 1}/${keys.length} hit ${status || "limit/auth"} — switching to next key.`
          );
          break; // Move directly to the next key instead of retrying all models on the same limited key
        }
        console.warn(`Model ${model} failed: ${error.message}. Falling back...`);
      }
    }
  }

  if (lastError && isKeyQuotaOrAuthError(lastError)) {
    const err = new Error("AI quota is temporarily busy. Please try again in a minute.");
    err.statusCode = 429;
    throw err;
  }
  throw lastError;
};

module.exports = {
  get groq() {
    return getGroqClient();
  },
  visionModels,
  textModels,
  callGroqWithFallback,
};
