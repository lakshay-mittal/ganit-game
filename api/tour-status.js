// Vercel Serverless Function: IP-hashed guest tour persistence via Supabase
const crypto = require("crypto");

const POST_WINDOW_MS = 60000;
const POST_MAX_REQ = 6;
const postBuckets = new Map();

function getClientIp(req) {
  const h = req.headers || {};
  const raw =
    h["x-vercel-forwarded-for"] ||
    h["x-real-ip"] ||
    h["x-forwarded-for"] ||
    "";
  return (Array.isArray(raw) ? raw[0] : raw).split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
}

function getIpHash(req) {
  return crypto.createHash("sha256").update(`gpl-tour:${getClientIp(req)}`).digest("hex");
}

function isPostRateLimited(ip) {
  const now = Date.now();
  if (postBuckets.size > 500) {
    for (const [k, v] of postBuckets) {
      if (now - v.start > POST_WINDOW_MS) postBuckets.delete(k);
    }
  }
  const entry = postBuckets.get(ip);
  if (!entry || now - entry.start > POST_WINDOW_MS) {
    postBuckets.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > POST_MAX_REQ;
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (req.method === "POST" && isPostRateLimited(getClientIp(req))) {
    return res.status(429).json({ error: "Too many requests" });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(200).json({ completed: false, configured: false });
  }

  const ipHash = getIpHash(req);
  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };

  try {
    const isPost = req.method === "POST";
    const r = await fetch(`${url}/rest/v1/rpc/guest_tour_status`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_ip_hash: ipHash, p_mark: isPost }),
      signal: AbortSignal.timeout(4000),
    });
    const completed = r.ok ? Boolean(await r.json()) : false;
    if (!isPost && completed) {
      res.setHeader("Cache-Control", "private, max-age=3600");
    }
    return res.status(200).json({ completed: isPost ? true : completed });
  } catch {
    return res.status(200).json({ completed: false });
  }
};
