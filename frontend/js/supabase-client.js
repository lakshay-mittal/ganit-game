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
  const PROFILE_TTL_MS = 60000;
  const lbMemCache = {};
  const profileMemCache = {};
  const inFlightLb = new Map();

  function readProfileCache(userId) {
    if (!userId) return null;
    if (profileMemCache[userId]) return profileMemCache[userId];
    try {
      const raw = localStorage.getItem(`gpl_profile_u_${userId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      profileMemCache[userId] = parsed;
      return parsed;
    } catch {
      return null;
    }
  }

  function writeProfileCache(userId, profile) {
    if (!userId) return;
    const entry = { ...profile, ts: Date.now() };
    profileMemCache[userId] = entry;
    try {
      localStorage.setItem(`gpl_profile_u_${userId}`, JSON.stringify(entry));
    } catch {}
  }

  function patchLbUserCache(userId, displayName, avatarUrl) {
    if (!userId) return;
    ["superover", "t5", "endless"].forEach((modeKey) => {
      const entry = readLbCache(modeKey);
      if (!entry || !Array.isArray(entry.rows)) return;
      let changed = false;
      const nextRows = entry.rows.map((r) => {
        if (r.userId === userId) {
          changed = true;
          return { ...r, name: displayName, avatarUrl: avatarUrl || null };
        }
        return r;
      });
      if (changed) writeLbCache(modeKey, nextRows);
    });
  }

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
    const { data: existing } = await client
      .from("profiles")
      .select("id, display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    const meta = user.user_metadata || {};
    const defaultName =
      meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "Player");
    const defaultAvatar = meta.avatar_url || meta.picture || null;

    if (!existing) {
      await client.from("profiles").insert({
        id: user.id,
        email: user.email || null,
        display_name: defaultName,
        avatar_url: defaultAvatar,
        updated_at: new Date().toISOString(),
      });
    } else {
      const patch = {};
      if (!existing.display_name && defaultName) patch.display_name = defaultName;
      if (!existing.avatar_url && defaultAvatar) patch.avatar_url = defaultAvatar;
      if (Object.keys(patch).length) {
        patch.updated_at = new Date().toISOString();
        await client.from("profiles").update(patch).eq("id", user.id);
      }
    }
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

  function readCachedAuthUser() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
          const parsed = JSON.parse(localStorage.getItem(k) || "null");
          const u = parsed?.user || parsed?.currentSession?.user;
          if (u && u.id) return u;
        }
      }
    } catch {}
    return null;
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

      // Hydrate synchronously from cached Supabase session to prevent logged-out UI flash
      const cachedUser = readCachedAuthUser();
      currentUser = cachedUser;
      onUserChange(currentUser);

      const { data } = await client.auth.getSession();
      const verifiedUser = data?.session?.user || null;
      const changed = (verifiedUser?.id || null) !== (cachedUser?.id || null);
      currentUser = verifiedUser;
      if (currentUser) {
        syncProfile(currentUser).catch(() => {});
      }
      if (changed) {
        onUserChange(currentUser);
      }

      client.auth.onAuthStateChange(async (event, session) => {
        const nextUser = session?.user || null;
        if (event === "INITIAL_SESSION") return;
        currentUser = nextUser;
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

    async signInWithGoogleIdToken(token, nonce) {
      if (!client) throw new Error("Supabase is not configured yet.");
      const { data, error } = await client.auth.signInWithIdToken({
        provider: "google",
        token,
        ...(nonce ? { nonce } : {}),
      });
      if (error) throw error;
      return data.user;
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

    getCachedProfile() {
      if (!currentUser) return null;
      const cached = readProfileCache(currentUser.id);
      if (cached) return cached;
      const meta = currentUser.user_metadata || {};
      return {
        displayName: meta.full_name || meta.name || (currentUser.email ? currentUser.email.split("@")[0] : "Player"),
        email: currentUser.email || "",
        phone: "",
        avatarUrl: meta.avatar_url || meta.picture || "",
      };
    },

    async getProfile() {
      if (!currentUser) return null;
      const fallback = this.getCachedProfile();
      if (!client) return fallback;
      if (fallback?.ts && Date.now() - fallback.ts < PROFILE_TTL_MS) {
        return fallback;
      }
      try {
        const { data } = await client
          .from("profiles")
          .select("display_name, email, phone, avatar_url")
          .eq("id", currentUser.id)
          .maybeSingle();
        if (!data) return fallback;
        const fresh = {
          displayName: data.display_name || fallback.displayName,
          email: data.email || fallback.email,
          phone: data.phone || "",
          avatarUrl: data.avatar_url || fallback.avatarUrl || "",
        };
        writeProfileCache(currentUser.id, fresh);
        return fresh;
      } catch {
        return fallback;
      }
    },

    updateProfile({ displayName, phone, avatarUrl }) {
      if (!client || !currentUser) throw new Error("Not signed in.");
      const cleanName = String(displayName || "").trim() || "Player";
      const cleanPhone = String(phone || "").trim();
      const cleanAvatar = avatarUrl ? String(avatarUrl).trim() : null;
      const uid = currentUser.id;
      const email = currentUser.email || "";

      const optimistic = {
        displayName: cleanName,
        email,
        phone: cleanPhone,
        avatarUrl: cleanAvatar || "",
      };

      // Sub-millisecond optimistic write-through cache + leaderboard patch
      writeProfileCache(uid, optimistic);
      patchLbUserCache(uid, cleanName, cleanAvatar);

      // Persist to Supabase in background (non-blocking)
      const syncPromise = client
        .from("profiles")
        .upsert({
          id: uid,
          email: email || null,
          display_name: cleanName,
          phone: cleanPhone || null,
          avatar_url: cleanAvatar,
          updated_at: new Date().toISOString(),
        })
        .then(({ error }) => {
          if (error) throw error;
          ["superover", "t5", "endless"].forEach((m) => invalidateLbCache(m));
        });

      return { ...optimistic, syncPromise };
    },

    getCachedPerformanceSummary() {
      if (!currentUser) return null;
      try {
        const raw = localStorage.getItem(`gpl_perf_u_${currentUser.id}`);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },

    async getPlayerPerformanceSummary() {
      if (!client || !currentUser) return null;
      try {
        const { data, error } = await client
          .from("matches")
          .select("strike_rate, accuracy")
          .eq("user_id", currentUser.id)
          .order("played_at", { ascending: false })
          .limit(10);
        if (error || !Array.isArray(data) || !data.length) return null;
        const avgAcc = Math.round(data.reduce((s, r) => s + (Number(r.accuracy) || 0), 0) / data.length);
        const avgSr = Math.round(data.reduce((s, r) => s + (Number(r.strike_rate) || 0), 0) / data.length);
        const recommendedLevel = avgAcc >= 80 && avgSr >= 300 ? 3 : avgAcc >= 58 && avgSr >= 200 ? 2 : 1;
        const summary = {
          matchesCount: data.length,
          avgAcc,
          avgSr,
          recommendedLevel,
          ts: Date.now(),
        };
        try {
          localStorage.setItem(`gpl_perf_u_${currentUser.id}`, JSON.stringify(summary));
        } catch {}
        return summary;
      } catch {
        return this.getCachedPerformanceSummary();
      }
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

      const persist = async () => {
        const rpc = await client.rpc("record_match_and_best", {
          p_mode_key: match.modeKey,
          p_runs: match.runs,
          p_wickets: match.wickets,
          p_balls_faced: match.ballsFaced,
          p_correct_count: match.correctCount,
          p_boundaries: match.boundaries,
          p_strike_rate: match.strikeRate,
          p_accuracy: match.accuracy,
          p_won: match.won,
        });
        if (!rpc.error) return;

        // Fallback if atomic RPC is not deployed yet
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
      };

      try {
        await persist();
      } catch {
        // Single retry for transient network/429 spikes
        await new Promise((r) => setTimeout(r, 400));
        await persist().catch(() => {});
      }
      writeLocalBest(match.modeKey, match.runs);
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
      if (inFlightLb.has(modeKey)) return inFlightLb.get(modeKey);

      const mapRows = (rows, nameMap = {}) =>
        rows.map((r, idx) => ({
          rank: idx + 1,
          userId: r.user_id || r.userId,
          name: r.display_name || r.name || nameMap[r.user_id] || "Player",
          avatarUrl: r.avatar_url || r.avatarUrl || null,
          runs: r.best_runs ?? r.runs,
          sr: r.best_sr ?? r.sr,
          isMe: Boolean(currentUser && (r.user_id || r.userId) === currentUser.id),
        }));

      const task = (async () => {
        // 1. Primary: Vercel Edge-cached endpoint (absorbs 1,000+ concurrent reads)
        try {
          const edgeRes = await fetch(
            `/api/leaderboard?mode=${encodeURIComponent(modeKey)}`,
            { signal: AbortSignal.timeout(4500) }
          );
          if (edgeRes.ok) {
            const payload = await edgeRes.json();
            if (Array.isArray(payload?.rows)) {
              const mapped = mapRows(payload.rows);
              writeLbCache(modeKey, mapped);
              return mapped;
            }
          }
        } catch {}

        // 2. Fallback: direct Supabase RPC
        const rpcRes = await client.rpc("get_leaderboard", { p_mode: modeKey });
        if (!rpcRes.error && Array.isArray(rpcRes.data)) {
          const mapped = mapRows(rpcRes.data);
          writeLbCache(modeKey, mapped);
          return mapped;
        }

        // 3. Fallback: 2-step REST query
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
      })();

      inFlightLb.set(modeKey, task);
      try {
        return await task;
      } finally {
        inFlightLb.delete(modeKey);
      }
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
