const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

describe("HTML, Security & Schema Contracts", () => {
  it("contains all critical DOM IDs in frontend/index.html", () => {
    const html = read("frontend/index.html");
    const requiredIds = [
      "start-screen",
      "game-screen",
      "summary-screen",
      "free-hit-popup",
      "user-menu",
      "menu-profile-btn",
      "menu-logout-btn",
      "profile-form",
      "profile-country-code",
      "profile-phone-input",
      "profile-save-status",
      "summary-stickman",
      "summary-verdict",
      "exit-modal",
      "confirm-exit-btn",
      "leaderboard-modal",
      "leaderboard-body",
      "trick-rank-btn",
      "trick-xp-pill",
      "trick-level-picker",
      "trick-deck-view",
    ];
    for (const id of requiredIds) {
      assert.ok(html.includes(`id="${id}"`), `Missing DOM id="${id}" in index.html`);
    }
    assert.ok(html.includes('value="IN" data-dial="+91" selected'), "India (+91) must be default country code");
  });

  it("enforces security headers and blocks /backend/supabase/ in vercel.json", () => {
    const cfg = JSON.parse(read("vercel.json"));
    const globalHeaders = cfg.headers.find((h) => h.source === "/(.*)");
    assert.ok(globalHeaders, "Missing global security headers block");
    const keys = new Set(globalHeaders.headers.map((h) => h.key));
    for (const k of [
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Strict-Transport-Security",
      "Content-Security-Policy",
    ]) {
      assert.ok(keys.has(k), `Missing security header ${k}`);
    }
    assert.ok(
      cfg.rewrites.some((r) => r.source.includes("/backend/supabase/")),
      "Missing rewrite blocking /backend/supabase/"
    );
  });

  it("locks profiles RLS to owner, enforces bounds, and revokes raw guest_tours access in schema.sql", () => {
    const sql = read("backend/supabase/schema.sql");
    assert.ok(sql.includes('create policy "Users can view their own profile"'));
    assert.ok(sql.includes("revoke select on public.profiles from anon;"));
    assert.ok(sql.includes("revoke all on public.guest_tours from anon, authenticated;"));
    assert.ok(sql.includes("chk_profiles_lengths"));
    assert.ok(sql.includes("chk_best_scores_bounds"));
    assert.ok(sql.includes("avatar_url text"));
    assert.ok(sql.includes("add column if not exists phone text"));
  });

  it("ensures seed_demo.sql scores never exceed mode-achievable maximums (superover<=27, t5<=100)", () => {
    const seed = read("backend/supabase/seed_demo.sql");
    for (const m of seed.matchAll(/'(superover|t5)'\s*,\s*(\d+)/g)) {
      const mode = m[1];
      const runs = Number(m[2]);
      if (mode === "superover") assert.ok(runs <= 27, `Impossible Super Over seed score: ${runs}`);
      if (mode === "t5") assert.ok(runs <= 100, `Impossible T5 seed score: ${runs}`);
    }
  });
});

describe("Frontend Security, Resilience & Flow Helpers", () => {
  const gameCode = read("frontend/js/game.js");

  function loadHelpers() {
    const snippets = [
      gameCode.match(/function escapeHtml[\s\S]*?\n\}/)[0],
      gameCode.match(/function safeAvatarUrl[\s\S]*?\n\}/)[0],
      gameCode.match(/function parseAndValidatePhone[\s\S]*?\n\}/)[0],
      gameCode.match(/function leaderboardRowsKey[\s\S]*?\n\}/)[0],
      gameCode.match(/function getSummaryCopy[\s\S]*?\n\}/)[0],
      gameCode.match(/function mapCategoryToTrickIndex[\s\S]*?\n\}/)[0],
      gameCode.match(/function buildSummaryCoachInsight[\s\S]*?\n\}/)[0],
    ].join("\n");
    const sandbox = { window: {}, URL };
    vm.runInNewContext(snippets, sandbox);
    return sandbox;
  }

  const h = loadHelpers();

  it("escapes XSS payloads and handles null/undefined/numeric inputs in escapeHtml", () => {
    assert.equal(h.escapeHtml(null), "");
    assert.equal(h.escapeHtml(undefined), "");
    assert.equal(h.escapeHtml(0), "0");
    const out = h.escapeHtml('<img src=x onerror="alert(\'xss\')">&');
    assert.ok(!out.includes("<") && !out.includes(">") && !out.includes('"') && !out.includes("'"));
  });

  it("validates avatar URLs strictly (blocks SVG data URLs, javascript:, vbscript:, http:)", () => {
    assert.equal(h.safeAvatarUrl("javascript:alert(1)"), "");
    assert.equal(h.safeAvatarUrl("vbscript:msgbox(1)"), "");
    assert.equal(h.safeAvatarUrl("//evil.com/avatar.png"), "");
    assert.equal(h.safeAvatarUrl("http://insecure.example.com/a.png"), "");
    assert.equal(h.safeAvatarUrl("data:image/svg+xml;base64,PHN2Zz4="), "");
    assert.equal(h.safeAvatarUrl("data:text/html;base64,PHNjcmlwdD4="), "");
    assert.equal(
      h.safeAvatarUrl("  https://lh3.googleusercontent.com/a.png  "),
      "https://lh3.googleusercontent.com/a.png"
    );
    assert.ok(h.safeAvatarUrl("data:image/jpeg;base64,/9j/4AAQ").startsWith("data:image/jpeg;base64,"));
  });

  it("validates mandatory Indian and international phone numbers including edge inputs", () => {
    for (const bad of ["", "   ", "abcde12345", "' OR 1=1 --", "<script>", "1234567890", "987654321", "98765432101"]) {
      assert.equal(h.parseAndValidatePhone(bad, "IN", "+91").valid, false, `Should reject "${bad}"`);
    }
    for (const goodIn of ["98765 43210", "(98765)-43210", "+91 98765 43210"]) {
      const res = h.parseAndValidatePhone(goodIn, "IN", "+91");
      assert.equal(res.valid, true, `Should accept "${goodIn}"`);
      assert.equal(res.e164, "+919876543210");
    }
    const intl = h.parseAndValidatePhone("(415) 555-2671", "US", "+1");
    assert.equal(intl.valid, true);
    assert.equal(intl.e164, "+14155552671");
    assert.equal(h.parseAndValidatePhone("12345", "US", "+1").valid, false);
  });

  it("detects identical vs changed leaderboard rows accurately", () => {
    const rows = [{ rank: 1, userId: "u1", name: "Aarav", avatarUrl: "https://a.com/1.jpg", runs: 34, isMe: false }];
    assert.equal(h.leaderboardRowsKey(rows), h.leaderboardRowsKey([...rows]));
    const updated = [{ ...rows[0], avatarUrl: "https://a.com/2.jpg" }];
    assert.notEqual(h.leaderboardRowsKey(rows), h.leaderboardRowsKey(updated));
  });

  it("skips exit confirmation before first ball or after match end, and switches screen before history.back", () => {
    assert.ok(gameCode.includes('const notStartedYet = state.ballsFaced === 0 && state.phase === "shot"'));
    assert.ok(gameCode.includes('const matchEndedOnResult = state.phase === "result" && getMatchOutcome().isOver'));
    const goHomeFn = gameCode.match(/function performGoHome[\s\S]*?\n\}/)[0];
    assert.ok(
      goHomeFn.indexOf('showScreen("start")') < goHomeFn.indexOf("history.back()"),
      "performGoHome must show start screen before calling history.back()"
    );
  });

  it("pops Tricks modal from trigger origin and prevents ArrowRight from closing on last page", () => {
    assert.ok(gameCode.includes("popModalFromOrigin(modal, e?.currentTarget)"));
    assert.ok(gameCode.includes('e.key === "ArrowRight") stepTrick(1, { allowCloseOnEnd: false })'));
    assert.ok(gameCode.includes("buildTargetedRemediationSlides"));
    assert.ok(gameCode.includes("getPlayerPerformanceSummary"));
  });

  it("build script produces opaque hashed assets with zero internal filenames in dist/index.html", () => {
    const { build } = require("../scripts/build");
    build();
    const distHtml = read("dist/index.html");
    for (const internalName of ["questions.js", "game.js", "supabase-client.js", "audio.js", "fx.js", "ai-questions.js", "config.js", "style.css"]) {
      assert.ok(!distHtml.includes(internalName), `Internal filename ${internalName} leaked into dist/index.html`);
    }
    assert.match(distHtml, /\/assets\/b\.[a-f0-9]{10}\.css/);
    assert.match(distHtml, /\/assets\/b\.[a-f0-9]{10}\.js/);
  });

  it("provides mode-appropriate summary messaging for Super Over, T5, and Net Practice", () => {
    const soLoss = h.getSummaryCopy("superover", false, 18, 6, 1, 22);
    assert.equal(soLoss.verdict, "BETTER LUCK NEXT TIME");
    assert.match(soLoss.quote, /Super Over/);

    const t5Loss = h.getSummaryCopy("t5", false, 80, 30, 1, 95);
    assert.equal(t5Loss.verdict, "BETTER LUCK NEXT TIME");
    assert.match(t5Loss.quote, /T5/);
    assert.ok(!/next over/i.test(t5Loss.quote));

    const netWin = h.getSummaryCopy("endless", false, 42, 12, 0, null);
    assert.equal(netWin.isVictory, true);
    assert.equal(netWin.verdict, "NET SESSION COMPLETE");
  });

  it("maps question categories to Tricks slides and builds strength/weakness coaching insights", () => {
    assert.equal(h.mapCategoryToTrickIndex("FAST √ROOT"), 6);
    assert.equal(h.mapCategoryToTrickIndex("SHAKUNTALA DEVI ∛"), 7);
    assert.equal(h.mapCategoryToTrickIndex("18% GST BILL"), 4);
    assert.equal(h.mapCategoryToTrickIndex("VEDIC CROSSWISE"), 9);

    const mockTricks = Array.from({ length: 10 }, (_, i) => ({ title: `Topic ${i}` }));
    const insight = h.buildSummaryCoachInsight(
      [
        { category: "VEDIC ×11", correct: true, timeMs: 2500 },
        { category: "FAST √ROOT", correct: false, timeMs: 11000 },
      ],
      mockTricks
    );
    assert.equal(insight.strongest.idx, 0);
    assert.equal(insight.weakest.length, 1);
    assert.equal(insight.weakest[0].idx, 6);
  });

  it("restricts answer-input to whole-number digits (0-9) on desktop and mobile", () => {
    const html = read("frontend/index.html");
    assert.ok(html.includes('inputmode="numeric"'));
    assert.ok(gameCode.includes("!/^[0-9]$/.test(e.key)"));
    assert.ok(gameCode.includes('e.target.value.replace(/\\D+/g, "")'));
  });

  it("initializes audio.js and supabase-client.js cleanly without browser globals", () => {
    const audioCode = read("frontend/js/audio.js");
    const audioSandbox = {
      window: { addEventListener() {}, removeEventListener() {} },
      document: { addEventListener() {}, visibilityState: "visible" },
      localStorage: { getItem: () => null, setItem() {} },
      setInterval: () => 1,
      clearInterval() {},
      Math,
    };
    audioSandbox.window.window = audioSandbox.window;
    vm.runInNewContext(audioCode, audioSandbox);
    assert.ok(audioSandbox.window.soundFX);
    // Should not throw when AudioContext is unavailable
    audioSandbox.window.soundFX.batHit();
    audioSandbox.window.soundFX.six();
    audioSandbox.window.soundFX.stopMusic();

    const sbCode = read("frontend/js/supabase-client.js");
    const sbSandbox = {
      window: {},
      localStorage: { getItem: () => null, setItem() {} },
      sessionStorage: { getItem: () => null, setItem() {} },
      Date,
      Math,
      JSON,
      Map,
      Promise,
      Set,
      console,
    };
    sbSandbox.window = sbSandbox;
    vm.runInNewContext(sbCode, sbSandbox);
    assert.equal(sbSandbox.gplBackend.isConfigured(), false);
    assert.throws(() => sbSandbox.gplBackend.updateProfile({ displayName: "Test", phone: "+919876543210" }), /Not signed in/);
  });
});
