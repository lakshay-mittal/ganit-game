// Supabase Auth & Database Adapter for Ganit Premier League
(function () {
  const LOCAL_BEST_KEY = "gpl_best_v1";

  function readLocalBest() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_BEST_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function writeLocalBest(modeKey, runs) {
    const best = readLocalBest();
    if (!best[modeKey] || runs > best[modeKey]) {
      best[modeKey] = runs;
      localStorage.setItem(LOCAL_BEST_KEY, JSON.stringify(best));
    }
  }

  const cfg = window.GPL_CONFIG || {};
  const configured =
    Boolean(cfg.SUPABASE_URL) &&
    Boolean(cfg.SUPABASE_ANON_KEY) &&
    !cfg.SUPABASE_URL.includes("YOUR_SUPABASE_URL") &&
    !cfg.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY") &&
    Boolean(window.supabase && window.supabase.createClient);

  const client = configured
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
    : null;

  let currentUser = null;
  const LB_CACHE_KEY = "gpl_lb_cache_v1";
  const LB_TTL_MS = 60000;
  const lbMemCache = {};

  function readLbCache(modeKey) {
    const mem = lbMemCache[modeKey];
    if (mem) return mem;
    try {
      const all = JSON.parse(sessionStorage.getItem(LB_CACHE_KEY) || "{}");
      if (all[modeKey]) {
        lbMemCache[modeKey] = all[modeKey];
        return all[modeKey];
      }
    } catch {}
    return null;
  }

  function writeLbCache(modeKey, rows) {
    const entry = { rows, ts: Date.now() };
    lbMemCache[modeKey] = entry;
    try {
      const all = JSON.parse(sessionStorage.getItem(LB_CACHE_KEY) || "{}");
      all[modeKey] = entry;
      sessionStorage.setItem(LB_CACHE_KEY, JSON.stringify(all));
    } catch {}
  }

  function invalidateLbCache(modeKey) {
    delete lbMemCache[modeKey];
    try {
      const all = JSON.parse(sessionStorage.getItem(LB_CACHE_KEY) || "{}");
      delete all[modeKey];
      sessionStorage.setItem(LB_CACHE_KEY, JSON.stringify(all));
    } catch {}
  }

  async function syncProfile(user) {
    if (!client || !user) return;
    const meta = user.user_metadata || {};
    const displayName =
      meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "Player");
    await client.from("profiles").upsert({
      id: user.id,
      email: user.email || null,
      display_name: displayName,
      avatar_url: meta.avatar_url || meta.picture || null,
      updated_at: new Date().toISOString(),
    });
  }

  async function migrateGuestScores(user) {
    if (!client || !user) return;
    const localBest = readLocalBest();
    const entries = Object.entries(localBest).filter(([, v]) => typeof v === "number" && v > 0);
    if (!entries.length) return;

    const { data: existing } = await client
      .from("user_best_scores")
      .select("mode_key, best_runs")
      .eq("user_id", user.id);

    const existingMap = {};
    (existing || []).forEach((row) => {
      existingMap[row.mode_key] = row.best_runs;
    });

    for (const [modeKey, runs] of entries) {
      if (!existingMap[modeKey] || runs > existingMap[modeKey]) {
        await client.from("user_best_scores").upsert({
          user_id: user.id,
          mode_key: modeKey,
          best_runs: runs,
          best_sr: 0,
          updated_at: new Date().toISOString(),
        });
      }
    }
  }

  window.gplBackend = {
    isConfigured() {
      return configured;
    },

    getUser() {
      return currentUser;
    },

    async initAuth(onUserChange) {
      if (!client) {
        onUserChange(null);
        return;
      }

      const { data } = await client.auth.getSession();
      currentUser = data?.session?.user || null;
      if (currentUser) {
        await syncProfile(currentUser);
      }
      onUserChange(currentUser);

      client.auth.onAuthStateChange(async (event, session) => {
        currentUser = session?.user || null;
        if (currentUser && (event === "SIGNED_IN" || event === "USER_UPDATED")) {
          await syncProfile(currentUser);
          await migrateGuestScores(currentUser);
        }
        onUserChange(currentUser);
      });
    },

    async signInWithGoogle() {
      if (!client) throw new Error("Supabase is not configured yet.");
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + window.location.pathname,
        },
      });
      if (error) throw error;
    },

    async signInWithEmail(email, password) {
      if (!client) throw new Error("Supabase is not configured yet.");
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.user;
    },

    async signUpWithEmail(email, password, displayName) {
      if (!client) throw new Error("Supabase is not configured yet.");
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: displayName || email.split("@")[0] },
        },
      });
      if (error) throw error;
      return data;
    },

    async signOut() {
      if (!client) return;
      await client.auth.signOut();
      currentUser = null;
    },

    async loadBestScores() {
      if (!client || !currentUser) {
        return readLocalBest();
      }
      const { data, error } = await client
        .from("user_best_scores")
        .select("mode_key, best_runs")
        .eq("user_id", currentUser.id);

      if (error) return readLocalBest();
      const map = {};
      (data || []).forEach((row) => {
        map[row.mode_key] = row.best_runs;
      });
      return map;
    },

    async recordMatch(match) {
      if (!client || !currentUser) {
        writeLocalBest(match.modeKey, match.runs);
        return;
      }

      await client.from("matches").insert({
        user_id: currentUser.id,
        mode_key: match.modeKey,
        runs: match.runs,
        wickets: match.wickets,
        balls_faced: match.ballsFaced,
        correct_count: match.correctCount,
        boundaries: match.boundaries,
        strike_rate: match.strikeRate,
        accuracy: match.accuracy,
        won: match.won,
      });

      const { data: existing } = await client
        .from("user_best_scores")
        .select("best_runs, best_sr")
        .eq("user_id", currentUser.id)
        .eq("mode_key", match.modeKey)
        .maybeSingle();

      if (!existing || match.runs > existing.best_runs) {
        await client.from("user_best_scores").upsert({
          user_id: currentUser.id,
          mode_key: match.modeKey,
          best_runs: match.runs,
          best_sr: match.strikeRate,
          updated_at: new Date().toISOString(),
        });
      }
      invalidateLbCache(match.modeKey);
    },

    getCachedLeaderboard(modeKey) {
      const cached = readLbCache(modeKey);
      if (!cached) return null;
      return {
        rows: cached.rows.map((r) => ({ ...r, isMe: Boolean(currentUser && r.userId === currentUser.id) })),
        fresh: Date.now() - cached.ts < LB_TTL_MS,
      };
    },

    async prefetchLeaderboards() {
      if (!client) return;
      await Promise.all(["t5", "superover", "endless"].map((m) => this.getLeaderboard(m).catch(() => [])));
    },

    async getLeaderboard(modeKey) {
      if (!client) return [];

      const mapRows = (rows, nameMap = {}) =>
        rows.map((r, idx) => ({
          rank: idx + 1,
          userId: r.user_id,
          name: r.display_name || nameMap[r.user_id] || "Player",
          runs: r.best_runs,
          sr: r.best_sr,
          isMe: Boolean(currentUser && r.user_id === currentUser.id),
        }));

      // Fast path: single-round-trip SQL RPC if deployed
      const rpcRes = await client.rpc("get_leaderboard", { p_mode: modeKey });
      if (!rpcRes.error && Array.isArray(rpcRes.data)) {
        const mapped = mapRows(rpcRes.data);
        writeLbCache(modeKey, mapped);
        return mapped;
      }

      // Fallback: 2-step query
      const { data: scores, error } = await client
        .from("user_best_scores")
        .select("user_id, best_runs, best_sr")
        .eq("mode_key", modeKey)
        .order("best_runs", { ascending: false })
        .order("best_sr", { ascending: false })
        .limit(10);

      if (error) {
        console.error("Leaderboard scores error:", error);
        throw new Error(error.message || "Failed to load scores");
      }
      if (!scores || !scores.length) {
        writeLbCache(modeKey, []);
        return [];
      }

      const userIds = scores.map((s) => s.user_id);
      const { data: profiles, error: profErr } = await client
        .from("profiles")
        .select("id, display_name")
        .in("id", userIds);

      if (profErr) console.warn("Leaderboard profiles warning:", profErr);

      const nameMap = {};
      (profiles || []).forEach((p) => {
        nameMap[p.id] = p.display_name || "Player";
      });

      const mapped = mapRows(scores, nameMap);
      writeLbCache(modeKey, mapped);
      return mapped;
    },

    async hasCompletedTour() {
      const TOUR_KEY = "gpl_tour_done_v1";
      if (currentUser && client) {
        const userKey = `gpl_tour_done_u_${currentUser.id}`;
        try {
          if (localStorage.getItem(userKey) === "1") return true;
        } catch {}
        try {
          const { data } = await client
            .from("profiles")
            .select("tour_completed")
            .eq("id", currentUser.id)
            .maybeSingle();
          if (data?.tour_completed) {
            try { localStorage.setItem(userKey, "1"); } catch {}
            return true;
          }
          return false;
        } catch {
          return false;
        }
      }

      try {
        if (localStorage.getItem(TOUR_KEY) === "1") return true;
      } catch {}

      try {
        const res = await fetch("/api/tour-status");
        if (res.ok) {
          const data = await res.json();
          if (data?.completed) {
            try { localStorage.setItem(TOUR_KEY, "1"); } catch {}
            return true;
          }
        }
      } catch {}
      return false;
    },

    async markTourCompleted() {
      const TOUR_KEY = "gpl_tour_done_v1";
      try {
        localStorage.setItem(TOUR_KEY, "1");
        if (currentUser) localStorage.setItem(`gpl_tour_done_u_${currentUser.id}`, "1");
      } catch {}

      if (currentUser && client) {
        try {
          await client
            .from("profiles")
            .update({ tour_completed: true })
            .eq("id", currentUser.id);
        } catch {}
      } else {
        fetch("/api/tour-status", { method: "POST" }).catch(() => {});
      }
    },
  };
})();
