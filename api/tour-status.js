// Vercel Serverless Function: IP-hashed guest tour persistence via Supabase
const crypto = require("crypto");

function getIpHash(req) {
  const fwd = req.headers["x-forwarded-for"] || "";
  const ip = (Array.isArray(fwd) ? fwd[0] : fwd).split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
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
    if (req.method === "POST") {
      await fetch(`${url}/rest/v1/guest_tours`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=ignore-duplicates" },
        body: JSON.stringify({ ip_hash: ipHash }),
      });
      return res.status(200).json({ completed: true });
    }

    const r = await fetch(
      `${url}/rest/v1/guest_tours?ip_hash=eq.${encodeURIComponent(ipHash)}&select=ip_hash&limit=1`,
      { headers, signal: AbortSignal.timeout(4000) }
    );
    const rows = r.ok ? await r.json() : [];
    const completed = Array.isArray(rows) && rows.length > 0;
    if (completed) {
      res.setHeader("Cache-Control", "private, max-age=3600");
    }
    return res.status(200).json({ completed });
  } catch {
    return res.status(200).json({ completed: false });
  }
};
