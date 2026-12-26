// Edge-Cached Leaderboard API (absorbs 1,000+ concurrent reads via Vercel CDN)
const VALID_MODES = new Set(["superover", "t5", "endless"]);

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const mode = String(req.query?.mode || "t5");
  if (!VALID_MODES.has(mode)) {
    return res.status(400).json({ error: "Invalid mode" });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(200).json({ rows: [], configured: false });
  }

  const headers = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };

  try {
    // 1. Fast path: single-round-trip Postgres RPC
    const rpcRes = await fetch(`${url}/rest/v1/rpc/get_leaderboard`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_mode: mode }),
      signal: AbortSignal.timeout(4500),
    });

    let rows = [];
    if (rpcRes.ok) {
      const data = await rpcRes.json();
      rows = (Array.isArray(data) ? data : []).map((r, idx) => ({
        rank: idx + 1,
        userId: r.user_id,
        name: r.display_name || "Player",
        avatarUrl: r.avatar_url || null,
        runs: r.best_runs,
        sr: r.best_sr,
      }));
    } else {
      // 2. Fallback: 2-step REST query
      const sRes = await fetch(
        `${url}/rest/v1/user_best_scores?mode_key=eq.${encodeURIComponent(mode)}&select=user_id,best_runs,best_sr&order=best_runs.desc,best_sr.desc&limit=10`,
        { headers, signal: AbortSignal.timeout(4500) }
      );
      if (!sRes.ok) {
        return res.status(502).json({ error: "Upstream score fetch failed" });
      }
      const scores = await sRes.json();
      if (Array.isArray(scores) && scores.length) {
        const ids = scores.map((s) => s.user_id).join(",");
        const pRes = await fetch(
          `${url}/rest/v1/profiles?id=in.(${ids})&select=id,display_name`,
          { headers, signal: AbortSignal.timeout(4500) }
        );
        const profiles = pRes.ok ? await pRes.json() : [];
        const nameMap = {};
        (profiles || []).forEach((p) => {
          nameMap[p.id] = p.display_name || "Player";
        });
        rows = scores.map((s, idx) => ({
          rank: idx + 1,
          userId: s.user_id,
          name: nameMap[s.user_id] || "Player",
          runs: s.best_runs,
          sr: s.best_sr,
        }));
      }
    }

    // Serve from Vercel Edge Cache for 30s; revalidate in background for 60s
    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");
    return res.status(200).json({ rows });
  } catch {
    return res.status(504).json({ error: "Leaderboard request timed out" });
  }
};
