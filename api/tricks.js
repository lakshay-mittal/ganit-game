// Serverless AI Tricks & Targeted Remediation Endpoint (Gemini-backed with instant client fallback)
const VALID_MODES = new Set(["level", "remediate"]);
const RATE_WINDOW_MS = 60000;
const RATE_MAX_REQ = 15;
const rateBuckets = new Map();

function getClientIp(req) {
  const h = req.headers || {};
  const raw = h["x-vercel-forwarded-for"] || h["x-real-ip"] || h["x-forwarded-for"] || "";
  return (Array.isArray(raw) ? raw[0] : raw).split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets) {
      if (now - v.start > RATE_WINDOW_MS) rateBuckets.delete(k);
    }
  }
  const entry = rateBuckets.get(ip);
  if (!entry || now - entry.start > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQ;
}

function isAllowedOrigin(req) {
  const h = req.headers || {};
  const origin = h.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const reqHost = h.host;
    if (reqHost && originHost === reqHost) return true;
    return originHost === "ganit-game.vercel.app" || originHost.startsWith("localhost:") || originHost.startsWith("127.0.0.1:");
  } catch {
    return false;
  }
}

function sanitizeMissedItem(m) {
  if (!m || typeof m !== "object") return null;
  const ans = Number(m.answer);
  if (!Number.isInteger(ans)) return null;
  const category = String(m.category || "")
    .replace(/[^A-Za-z0-9 ×÷+\-=%√∛•]/g, "")
    .slice(0, 24);
  const prompt = String(m.prompt || "")
    .replace(/[^A-Za-z0-9 ×÷+\-=%√∛₹.,?()]/g, "")
    .slice(0, 48);
  if (!prompt) return null;
  return { category, prompt, answer: ans };
}

function sanitizeTrick(t) {
  if (!t || typeof t.title !== "string" || !Array.isArray(t.steps) || !t.practice) return null;
  const ans = Number(t.practice.answer);
  if (!Number.isInteger(ans) || !Array.isArray(t.practice.options) || t.practice.options.length < 2) {
    return null;
  }
  return {
    title: String(t.title).slice(0, 60),
    tier: String(t.tier || "ADAPTIVE").slice(0, 20),
    level: [1, 2, 3].includes(Number(t.level)) ? Number(t.level) : 2,
    example: String(t.example || "").slice(0, 48),
    coach: String(t.coach || "Follow these steps to solve this fast.").slice(0, 140),
    steps: t.steps.slice(0, 4).map((s, idx) => ({
      label: String(s.label || (idx === t.steps.length - 1 ? "Answer" : `Step ${idx + 1}`)).slice(0, 16),
      text: String(s.text || "").slice(0, 140),
      final: Boolean(s.final || idx === t.steps.length - 1),
    })),
    practice: {
      prompt: String(t.practice.prompt || "").slice(0, 100),
      options: t.practice.options.slice(0, 3).map((n) => Number(n)).filter(Number.isFinite),
      answer: ans,
      praise: String(t.practice.praise || "Clean strike! You nailed the shortcut.").slice(0, 140),
    },
    aiGenerated: true,
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ error: "Forbidden origin" });
  }
  if (isRateLimited(getClientIp(req))) {
    return res.status(429).json({ error: "Too many requests" });
  }

  const body = req.body || {};
  const mode = String(body.mode || "level");
  if (!VALID_MODES.has(mode)) {
    return res.status(400).json({ error: "Invalid mode" });
  }

  const level = [1, 2, 3].includes(Number(body.level)) ? Number(body.level) : 1;
  const missed = Array.isArray(body.missed)
    ? body.missed.slice(0, 4).map(sanitizeMissedItem).filter(Boolean)
    : [];

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({ tricks: [], aiGenerated: false });
  }

  const prompt =
    mode === "remediate" && missed.length
      ? [
          `You are Coach Ganit, an encouraging Vedic & mental math cricket coach.`,
          `The player just missed these specific questions in a match: ${JSON.stringify(
            missed.map((m) => ({ category: m.category, prompt: m.prompt, answer: m.answer }))
          )}.`,
          `Generate ${Math.min(3, missed.length)} dedicated remediation trick cards (NOT generic tricks — specifically targeting these missed question types with fresh numbers).`,
          `Return ONLY a JSON array of objects: { "title", "tier", "level", "example", "coach", "steps": [{ "label", "text", "final" }], "practice": { "prompt", "options": [3 integers including answer], "answer": integer, "praise" } }.`,
        ].join("\n")
      : [
          `You are Coach Ganit, a Vedic & mental math cricket coach.`,
          `Generate 3 fresh, dynamic Level ${level} (1=Easy, 2=Medium, 3=Hard) mental math tricks with randomized numbers.`,
          `Return ONLY a JSON array of objects: { "title", "tier", "level": ${level}, "example", "coach", "steps": [{ "label", "text", "final" }], "practice": { "prompt", "options": [3 integers including answer], "answer": integer, "praise" } }.`,
        ].join("\n");

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.9,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(4500),
    });
    if (!r.ok) {
      return res.status(200).json({ tricks: [], aiGenerated: false });
    }
    const data = await r.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const parsed = JSON.parse(raw);
    const list = (Array.isArray(parsed) ? parsed : parsed?.tricks || [])
      .map(sanitizeTrick)
      .filter(Boolean);
    return res.status(200).json({ tricks: list, aiGenerated: list.length > 0 });
  } catch {
    return res.status(200).json({ tricks: [], aiGenerated: false });
  }
};
