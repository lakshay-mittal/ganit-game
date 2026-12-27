// Shared Vercel Serverless HTTP, Origin, Env & Rate-Limit Helpers (not exposed as a route)

function getClientIp(req) {
  const h = (req && req.headers) || {};
  const raw = h["x-vercel-forwarded-for"] || h["x-real-ip"] || h["x-forwarded-for"] || "";
  return (
    (Array.isArray(raw) ? raw[0] : raw).split(",")[0].trim() ||
    req?.socket?.remoteAddress ||
    "unknown"
  );
}

function isAllowedOrigin(req) {
  const h = (req && req.headers) || {};
  const origin = h.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    if (h.host && originHost === h.host) return true;
    return (
      originHost === "ganit-game.vercel.app" ||
      originHost.startsWith("localhost:") ||
      originHost.startsWith("127.0.0.1:")
    );
  } catch {
    return false;
  }
}

function createRateLimiter(windowMs, maxReq) {
  const buckets = new Map();
  return function isRateLimited(key) {
    const now = Date.now();
    if (buckets.size > 500) {
      for (const [k, v] of buckets) {
        if (now - v.start > windowMs) buckets.delete(k);
      }
    }
    const entry = buckets.get(key);
    if (!entry || now - entry.start > windowMs) {
      buckets.set(key, { start: now, count: 1 });
      return false;
    }
    entry.count += 1;
    return entry.count > maxReq;
  };
}

function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return {
    url,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
  };
}

module.exports = {
  getClientIp,
  isAllowedOrigin,
  createRateLimiter,
  getSupabaseConfig,
};
