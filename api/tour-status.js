const crypto = require("crypto");
const { getClientIp, createRateLimiter, getSupabaseConfig } = require("./_lib/http");

const isPostRateLimited = createRateLimiter(60000, 6);

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (req.method === "POST" && isPostRateLimited(getClientIp(req))) {
    return res.status(429).json({ error: "Too many requests" });
  }

  const cfg = getSupabaseConfig();
  if (!cfg) {
    return res.status(200).json({ completed: false, configured: false });
  }
  const { url, headers } = cfg;
  const ipHash = crypto.createHash("sha256").update(`gpl-tour:${getClientIp(req)}`).digest("hex");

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
