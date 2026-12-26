// Optional Live AI Question Batch Generator (Gemini / Custom Endpoint)
// Prefetches randomized, non-standard mental math questions per match,
// with instant fallback to the procedural engine in questions.js.
(function () {
  const queues = { 1: [], 2: [], 3: [] };
  let isFetching = false;

  function getApiKey() {
    const key = window.GPL_CONFIG?.GEMINI_API_KEY || "";
    if (!key || key.includes("YOUR_GEMINI_API_KEY")) return "";
    return key;
  }

  function isValidQuestion(q) {
    return (
      q &&
      typeof q.prompt === "string" &&
      q.prompt.trim().length > 0 &&
      typeof q.answer === "number" &&
      Number.isInteger(q.answer) &&
      typeof q.category === "string" &&
      typeof q.hint === "string" &&
      [1, 2, 3].includes(Number(q.tier))
    );
  }

  async function fetchAIBatch() {
    const apiKey = getApiKey();
    const customEndpoint = window.GPL_CONFIG?.AI_ENDPOINT || "";
    if ((!apiKey && !customEndpoint) || isFetching) return;

    isFetching = true;
    const seed = Math.floor(Math.random() * 1000000);
    const systemPrompt = [
      `Seed: ${seed}. Generate 12 fresh, non-standard, randomized Indian-context mental math questions for a fast cricket game.`,
      `Return ONLY a JSON array of objects with keys: "tier" (1, 2, or 3), "category" (short uppercase tag), "prompt" (concise question under 65 chars), "answer" (exact integer ONLY, no decimals or units), "hint" (1-line mental math shortcut).`,
      `Include 4 questions per tier:`,
      `- Tier 1 (10s, Easy): quick ×11, missing factors, UPI cashback %, number patterns, tapri bills.`,
      `- Tier 2 (13s, Medium): Vedic Nikhilam (deficits 6-16), (a-b)(a+b), ×125/×15, 18%/28% GST on non-round bills, ratio splits, 2-step cricket chases.`,
      `- Tier 3 (16s, Hard but with a crisp 1-line shortcut): 2-digit crosswise multiplication, above-100 with carry, 3-digit ×11 with carries, 5-6 digit cube roots, 4-5 digit square roots, train+bridge crossing, markup+discount profit, batting average boost.`,
      `Vary phrasing every time so no two matches feel alike. Double-check every integer answer!`,
    ].join("\n");

    try {
      let rawText = "";
      if (customEndpoint) {
        const res = await fetch(customEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: systemPrompt, seed }),
        });
        if (!res.ok) return;
        const data = await res.json();
        rawText = typeof data === "string" ? data : JSON.stringify(data.questions || data);
      } else {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemPrompt }] }],
            generationConfig: {
              temperature: 1.0,
              responseMimeType: "application/json",
            },
          }),
        });
        if (!res.ok) return;
        const data = await res.json();
        rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      }

      const parsed = JSON.parse(rawText);
      const list = Array.isArray(parsed) ? parsed : parsed?.questions || [];
      list.forEach((q) => {
        if (isValidQuestion(q)) {
          queues[Number(q.tier)].push({
            category: q.category.slice(0, 22),
            prompt: q.prompt,
            answer: q.answer,
            hint: q.hint,
            aiGenerated: true,
          });
        }
      });
    } catch {
      // Silently fall back to procedural generator
    } finally {
      isFetching = false;
    }
  }

  window.prefetchMatchQuestions = function () {
    fetchAIBatch();
  };

  window.getNextQuestion = function (tier) {
    const qList = queues[tier];
    if (qList && qList.length > 0) {
      const next = qList.shift();
      if (qList.length <= 1) fetchAIBatch();
      return next;
    }
    return window.generateQuestion(tier);
  };
})();
