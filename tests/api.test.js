const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const leaderboardHandler = require("../api/leaderboard");
const tourStatusHandler = require("../api/tour-status");
const tricksHandler = require("../api/tricks");

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("Serverless API Endpoints", () => {
  it("api/leaderboard rejects non-GET and invalid modes", async () => {
    for (const method of ["POST", "PUT", "DELETE"]) {
      const r = mockRes();
      await leaderboardHandler({ method, query: { mode: "t5" } }, r);
      assert.equal(r.statusCode, 405);
    }

    for (const badMode of ["invalid", "t5; DROP TABLE profiles", "__proto__"]) {
      const r = mockRes();
      await leaderboardHandler({ method: "GET", query: { mode: badMode } }, r);
      assert.equal(r.statusCode, 400);
    }
  });

  it("api/leaderboard handles missing env config gracefully", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_ANON_KEY;
    try {
      const res = mockRes();
      await leaderboardHandler({ method: "GET" }, res);
      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.body, { rows: [], configured: false });
    } finally {
      if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
      if (prevKey !== undefined) process.env.SUPABASE_ANON_KEY = prevKey;
    }
  });

  it("api/leaderboard maps RPC rows including avatarUrl and sets edge cache header", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_ANON_KEY;
    const prevFetch = global.fetch;

    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "anon-key";
    global.fetch = async () => ({
      ok: true,
      async json() {
        return [{ user_id: "u1", display_name: "Aarav", avatar_url: "https://example.com/a.jpg", best_runs: 34, best_sr: 567 }];
      },
    });

    try {
      const res = mockRes();
      await leaderboardHandler({ method: "GET", query: { mode: "superover" } }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.rows.length, 1);
      assert.equal(res.body.rows[0].avatarUrl, "https://example.com/a.jpg");
      assert.match(res.headers["Cache-Control"], /s-maxage=30/);
    } finally {
      global.fetch = prevFetch;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_ANON_KEY;
      else process.env.SUPABASE_ANON_KEY = prevKey;
    }
  });

  it("api/leaderboard returns 502 on upstream failure and 504 on timeout", async () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_ANON_KEY;
    const prevFetch = global.fetch;

    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "anon-key";

    try {
      global.fetch = async () => ({ ok: false });
      const res502 = mockRes();
      await leaderboardHandler({ method: "GET", query: { mode: "t5" } }, res502);
      assert.equal(res502.statusCode, 502);

      global.fetch = async () => {
        throw new Error("timeout");
      };
      const res504 = mockRes();
      await leaderboardHandler({ method: "GET", query: { mode: "t5" } }, res504);
      assert.equal(res504.statusCode, 504);
    } finally {
      global.fetch = prevFetch;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_ANON_KEY;
      else process.env.SUPABASE_ANON_KEY = prevKey;
    }
  });

  it("api/tour-status rejects unsupported methods and handles missing headers or fetch failure", async () => {
    for (const method of ["PUT", "DELETE", "PATCH"]) {
      const r = mockRes();
      await tourStatusHandler({ method, headers: {} }, r);
      assert.equal(r.statusCode, 405);
    }

    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_ANON_KEY;
    const prevFetch = global.fetch;
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "anon-key";

    try {
      // Missing x-forwarded-for & timeout should fail open cleanly
      global.fetch = async () => {
        throw new Error("network down");
      };
      const rGet = mockRes();
      await tourStatusHandler({ method: "GET", headers: {} }, rGet);
      assert.equal(rGet.statusCode, 200);
      assert.equal(rGet.body.completed, false);

      global.fetch = async () => ({ ok: true, async json() { return []; } });
      const rPost = mockRes();
      await tourStatusHandler({ method: "POST", headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } }, rPost);
      assert.equal(rPost.statusCode, 200);
      assert.equal(rPost.body.completed, true);
    } finally {
      global.fetch = prevFetch;
      if (prevUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevUrl;
      if (prevKey === undefined) delete process.env.SUPABASE_ANON_KEY;
      else process.env.SUPABASE_ANON_KEY = prevKey;
    }
  });

  it("api/tricks validates method/mode and gracefully falls back without GEMINI_API_KEY", async () => {
    const rGet = mockRes();
    await tricksHandler({ method: "GET" }, rGet);
    assert.equal(rGet.statusCode, 405);

    const rBad = mockRes();
    await tricksHandler({ method: "POST", body: { mode: "evil" } }, rBad);
    assert.equal(rBad.statusCode, 400);

    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const rOk = mockRes();
      await tricksHandler({ method: "POST", body: { mode: "level", level: 2 } }, rOk);
      assert.equal(rOk.statusCode, 200);
      assert.deepEqual(rOk.body, { tricks: [], aiGenerated: false });
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
