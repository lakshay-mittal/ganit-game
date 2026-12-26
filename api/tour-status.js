// Vercel Serverless Function: IP-hashed guest tour persistence via Supabase
const crypto = require("crypto");

function getIpHash(req) {
  const raw =
    req.headers["x-vercel-forwarded-for"] ||
    req.headers["x-real-ip"] ||
    req.headers["x-forwarded-for"] ||
    "";
  const ip = (Array.isArray(raw) ? raw[0] : raw).split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
  return crypto.createHash("sha256").update(`gpl-tour:${ip}`).digest("hex");
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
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
