// Ganit Premier League — Core Game Engine

const MODES = {
  superover: { name: "Super Over", balls: 6, wickets: 2, target: 22 },
  t5: { name: "T5 Chase", balls: 30, wickets: 3, target: 95 },
  endless: { name: "Net Practice", balls: Infinity, wickets: 3, target: null },
};

const TIER_CONFIG = {
  1: { label: "1–2 Runs", timeMs: 10000, baseRuns: 2, slowRuns: 1 },
  2: { label: "4 Runs", timeMs: 13000, baseRuns: 4, slowRuns: 4 },
  3: { label: "6 Runs", timeMs: 16000, baseRuns: 6, slowRuns: 6 },
};

const COMMENTARY = {
  six: [
    "MAXIMUM! Out of Wankhede and into Marine Drive!",
    "Calculated like Shakuntala Devi! Pure sixer!",
    "That's huge! The Vedic sutra sends it sailing over long-on!",
    "Clean strike! No calculator needed for that beast!",
  ],
  four: [
    "CRACKING FOUR! Pierces the gap at cover!",
    "Precision math! Races away to the boundary rope!",
    "Textbook Vedic drive—four runs all the way!",
  ],
  run: [
    "Quick single! Good rotation of the strike.",
    "Nudged into the gap for a couple of runs.",
  ],
  out: [
    "CLEAN BOWLED! Stumps cartwheeling!",
    "Trapped LBW by mental arithmetic!",
    "Caught at slip! Tough delivery!",
    "TIME UP! Run out at the non-striker's end!",
  ],
};

const state = {
  modeKey: "t5",
  runs: 0,
  wickets: 0,
  ballsFaced: 0,
  correctCount: 0,
  boundaries: 0,
  streak: 0,
  freeHit: false,
  ballLog: [],
  ballDetails: [],
  currentTier: 1,
  currentQ: null,
  timerId: null,
  startTime: 0,
  durationMs: 0,
  remainingMs: 0,
  phase: "start", // start | shot | question | result | summary
  matchRecorded: false,
};

// DOM Refs
const el = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeAvatarUrl(url) {
  const raw = String(url || "").trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

function renderAvatarMarkup(avatarUrl, name) {
  const safeUrl = safeAvatarUrl(avatarUrl);
  if (safeUrl) {
    return `<img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(name || "Player")}" referrerpolicy="no-referrer" />`;
  }
  return escapeHtml((name || "P").charAt(0).toUpperCase());
}

const screens = {
  start: el("start-screen"),
  game: el("game-screen"),
  summary: el("summary-screen"),
};

const phases = {
  shot: el("shot-phase"),
  question: el("question-phase"),
  result: el("result-phase"),
};

// --- Storage ---
async function renderBestScores() {
  const best = window.gplBackend ? await window.gplBackend.loadBestScores() : {};
  ["superover", "t5", "endless"].forEach((modeKey) => {
    const badge = el(`best-${modeKey}`);
    if (!badge) return;
    const score = Number(best[modeKey]);
    if (score > 0) {
      badge.textContent = `BEST • ${score} RUNS`;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  });
}

// --- Screen & Phase Helpers ---
function showScreen(name) {
  Object.values(screens).forEach((s) => {
    s.classList.add("hidden");
    s.classList.remove("screen-enter");
  });
  screens[name].classList.remove("hidden");
  void screens[name].offsetWidth;
  screens[name].classList.add("screen-enter");

  const inGame = name === "game";
  document.body.classList.toggle("on-landing", name === "start");
  document.body.classList.toggle("in-game", inGame);
  el("home-btn").classList.toggle("hidden", !inGame);
  el("auth-btn").classList.toggle("hidden", inGame);
  el("leaderboard-btn").classList.toggle("hidden", inGame);
  if (!inGame) {
    el("how-to-btn")?.classList.remove("hidden");
  }
  if (typeof window.syncLandingScrollTriggers === "function") {
    window.syncLandingScrollTriggers(name === "start");
  }
  window.gplSutra?.onScreenChange(name);
}

let pushedMatchHistory = false;
let pendingPopExit = false;

function getMatchOutcome() {
  const mode = MODES[state.modeKey];
  if (!mode) return { won: false, lost: false, isOver: false };
  const won = mode.target !== null && state.runs >= mode.target;
  const lost = state.wickets >= mode.wickets || state.ballsFaced >= mode.balls;
  return { won, lost, isOver: won || lost };
}

function recordCompletedMatchIfNeeded(won) {
  if (state.matchRecorded || !window.gplBackend) return Promise.resolve();
  state.matchRecorded = true;
  const { sr, acc } = calcRates();
  return window.gplBackend.recordMatch({
    modeKey: state.modeKey,
    runs: state.runs,
    wickets: state.wickets,
    ballsFaced: state.ballsFaced,
    correctCount: state.correctCount,
    boundaries: state.boundaries,
    strikeRate: sr,
    accuracy: acc,
    won: Boolean(won),
  });
}

let freeHitPopupTimer = null;

function hideFreeHitPopup() {
  if (freeHitPopupTimer) {
    clearTimeout(freeHitPopupTimer);
    freeHitPopupTimer = null;
  }
  el("free-hit-popup")?.classList.add("hidden");
}

function showFreeHitPopup() {
  const popup = el("free-hit-popup");
  if (!popup) return;
  hideFreeHitPopup();
  popup.classList.remove("hidden");
  freeHitPopupTimer = setTimeout(() => {
    popup.classList.add("hidden");
    freeHitPopupTimer = null;
  }, 2200);
}

function performGoHome(fromPopState = false) {
  const shouldPopHistory = !fromPopState && pushedMatchHistory;
  pushedMatchHistory = false;
  clearInterval(state.timerId);
  hideFreeHitPopup();
  screens.game.classList.remove("is-paused");
  if (window.gplFX) window.gplFX.setUrgent(false);

  const outcome = getMatchOutcome();
  const pendingRecord =
    state.phase === "result" && outcome.isOver && !state.matchRecorded
      ? recordCompletedMatchIfNeeded(outcome.won)
      : Promise.resolve();

  state.phase = "start";
  showScreen("start");
  pendingRecord.then(() => renderBestScores());
  maybeStartPlatformTour(user ? user.id : "guest");

  if (shouldPopHistory) {
    history.back();
  }
}

function goHome(fromPopState = false) {
  const inGameScreen = !screens.game.classList.contains("hidden");
  const notStartedYet = state.ballsFaced === 0 && state.phase === "shot";
  const matchEndedOnResult = state.phase === "result" && getMatchOutcome().isOver;

  if (!inGameScreen || notStartedYet || matchEndedOnResult) {
    performGoHome(fromPopState);
    return;
  }

  pendingPopExit = fromPopState;
  if (state.phase === "question") {
    pauseTimer();
  }
  screens.game.classList.add("is-paused");
  el("exit-modal").classList.remove("hidden");
}

function cancelExitModal() {
  el("exit-modal").classList.add("hidden");
  screens.game.classList.remove("is-paused");
  if (pendingPopExit) {
    pendingPopExit = false;
    history.pushState({ screen: "game", mode: state.modeKey }, "", "#play");
    pushedMatchHistory = true;
  }
  if (state.phase === "question" && state.remainingMs > 0) {
    resumeTimer();
  }
}

function showPhase(name) {
  state.phase = name;
  Object.values(phases).forEach((p) => {
    p.classList.add("hidden");
    p.classList.remove("phase-enter");
  });
  phases[name].classList.remove("hidden");
  void phases[name].offsetWidth;
  phases[name].classList.add("phase-enter");
  el("how-to-btn")?.classList.toggle("hidden", name === "question");
  document.querySelector(".commentary-ticker")?.classList.toggle("hidden", name === "result");
  window.gplSutra?.onBallPhase(name === "question");
}

function calcRates() {
  if (state.ballsFaced <= 0) return { sr: 0, acc: 0 };
  return {
    sr: Math.round((state.runs / state.ballsFaced) * 100),
    acc: Math.round((state.correctCount / state.ballsFaced) * 100),
  };
}

function bindModalDismiss(modalId, ...closeIds) {
  const modal = el(modalId);
  if (!modal) return;
  const hide = () => modal.classList.add("hidden");
  closeIds.forEach((id) => el(id)?.addEventListener("click", hide));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) hide();
  });
}

// --- Match Lifecycle ---
function startMatch(modeKey) {
  state.modeKey = modeKey;
  state.runs = 0;
  state.wickets = 0;
  state.ballsFaced = 0;
  state.correctCount = 0;
  state.boundaries = 0;
  state.streak = 0;
  state.freeHit = false;
  state.ballLog = [];
  state.ballDetails = [];
  state.matchRecorded = false;
  hideFreeHitPopup();

  if (!pushedMatchHistory) {
    history.pushState({ screen: "game", mode: modeKey }, "", "#play");
    pushedMatchHistory = true;
  }

  showScreen("game");
  updateHUD();
  if (window.prefetchMatchQuestions) window.prefetchMatchQuestions();
  el("ticker-text").textContent = `${MODES[modeKey].name} underway! Choose your opening shot.`;
  showPhase("shot");
}

function updateHUD() {
  const mode = MODES[state.modeKey];
  el("score-display").textContent = `${state.runs}/${state.wickets}`;

  const overs = `${Math.floor(state.ballsFaced / 6)}.${state.ballsFaced % 6}`;
  el("overs-display").textContent = `(${overs} ov)`;

  const chaseWrap = el("chase-progress-wrap");
  if (mode.target !== null) {
    el("target-box").classList.remove("hidden");
    el("target-display").textContent = mode.target;
    const needRuns = Math.max(0, mode.target - state.runs);
    const ballsLeft = Math.max(0, mode.balls - state.ballsFaced);
    el("need-display").textContent = `${needRuns} off ${ballsLeft}b`;
    if (chaseWrap) {
      const pct = Math.min(100, Math.round((state.runs / mode.target) * 100));
      chaseWrap.classList.remove("hidden");
      if (el("chase-progress-fill")) el("chase-progress-fill").style.width = `${pct}%`;
      if (el("chase-progress-pct")) el("chase-progress-pct").textContent = `${pct}%`;
    }
  } else {
    el("target-box").classList.add("hidden");
    el("need-display").textContent = `${mode.wickets - state.wickets} wkts left`;
    chaseWrap?.classList.add("hidden");
  }

  const { sr } = calcRates();
  el("sr-display").textContent = sr;
  el("streak-display").textContent =
    state.streak === 2
      ? "2x • 1 for Free Hit"
      : `${state.streak}${state.streak >= 3 ? "x" : ""}`;

  // Ball tracker (last 18 balls)
  const tracker = el("ball-tracker");
  tracker.innerHTML = "";
  state.ballLog.slice(-18).forEach((b) => {
    const dot = document.createElement("span");
    dot.className = `ball-dot ${b === "W" ? "w" : "r" + b}`;
    dot.textContent = b;
    tracker.appendChild(dot);
  });
}

function chooseShot(tier) {
  if (state.phase !== "shot") return;
  state.currentTier = tier;
  state.currentQ = window.getNextQuestion
    ? window.getNextQuestion(tier)
    : window.generateQuestion(tier);

  const cfg = TIER_CONFIG[tier];
  const lvl = window.getPlayerLevel ? window.getPlayerLevel() : 1;
  const lvlNames = { 1: "LVL 1", 2: "LVL 2 PRO", 3: "LVL 3 MASTER" };
  el("q-category").textContent = `${state.currentQ.category} • ${lvlNames[lvl] || "LVL 1"}`;
  el("q-reward").textContent = `Playing for ${cfg.label}`;

  const promptEl = el("q-prompt");
  promptEl.textContent = state.currentQ.prompt;
  promptEl.classList.remove("pop-in");
  void promptEl.offsetWidth;
  promptEl.classList.add("pop-in");

  const input = el("answer-input");
  const isTouch =
    (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
    navigator.maxTouchPoints > 0;
  input.readOnly = isTouch;
  input.value = "";
  showPhase("question");
  if (!isTouch) {
    input.focus({ preventScroll: true });
  }

  startTimer(cfg.timeMs);
}

function startTimer(durationMs) {
  state.durationMs = durationMs;
  state.remainingMs = durationMs;
  const bar = el("timer-bar");
  const urgencyEl = el("timer-urgency");
  bar.classList.remove("urgent");
  if (urgencyEl) urgencyEl.classList.add("hidden");
  if (window.gplFX) window.gplFX.setUrgent(false);
  bar.style.transform = "scaleX(1)";
  resumeTimer();
}

function pauseTimer() {
  clearInterval(state.timerId);
  state.timerId = null;
  const elapsed = performance.now() - state.startTime;
  state.remainingMs = Math.max(0, state.remainingMs - elapsed);
}

function resumeTimer() {
  clearInterval(state.timerId);
  state.startTime = performance.now();
  const bar = el("timer-bar");
  const urgencyEl = el("timer-urgency");
  const totalMs = state.durationMs || 10000;
  const sliceMs = state.remainingMs;

  state.timerId = setInterval(() => {
    const elapsed = performance.now() - state.startTime;
    const leftMs = Math.max(0, sliceMs - elapsed);
    const pct = (leftMs / totalMs) * 100;
    bar.style.transform = `scaleX(${pct / 100})`;
    if (pct < 30) {
      bar.classList.add("urgent");
      if (urgencyEl) urgencyEl.classList.remove("hidden");
      if (window.gplFX) window.gplFX.setUrgent(true);
    }
    if (leftMs <= 0) {
      clearInterval(state.timerId);
      if (urgencyEl) urgencyEl.classList.add("hidden");
      if (window.gplFX) window.gplFX.setUrgent(false);
      handleBallOutcome(false, true, totalMs);
    }
  }, 40);
}

function submitAnswer() {
  if (state.phase !== "question") return;
  const input = el("answer-input");
  const raw = input.value.trim();
  if (!raw) return;

  input.blur();
  clearInterval(state.timerId);
  const urgencyEl = el("timer-urgency");
  if (urgencyEl) urgencyEl.classList.add("hidden");
  if (window.gplFX) window.gplFX.setUrgent(false);
  const elapsed = state.durationMs - Math.max(0, state.remainingMs - (performance.now() - state.startTime));
  const userAns = Number(raw);
  const isCorrect = !Number.isNaN(userAns) && userAns === state.currentQ.answer;
  handleBallOutcome(isCorrect, false, elapsed);
}

function handleBallOutcome(isCorrect, timedOut, elapsedMs) {
  const cfg = TIER_CONFIG[state.currentTier];
  state.ballsFaced += 1;

  let badgeText = "";
  let badgeClass = "";
  let comm = "";

  if (isCorrect) {
    state.correctCount += 1;
    state.streak += 1;
    const isFast = elapsedMs <= cfg.timeMs * 0.45;
    const scored = state.currentTier === 1 ? (isFast ? 2 : 1) : cfg.baseRuns;
    state.runs += scored;
    state.ballLog.push(String(scored));

    if (scored >= 4) state.boundaries += 1;

    if (scored === 6) {
      window.soundFX.six();
      if (window.haptic) window.haptic("win");
      const fx = window.gplFX?.burstSix();
      badgeText = fx?.badge || "MAXIMUM! +6";
      badgeClass = "six";
      comm = fx?.commentary || COMMENTARY.six[0];
    } else if (scored === 4) {
      window.soundFX.four();
      if (window.haptic) window.haptic("win");
      const fx = window.gplFX?.burstFour();
      badgeText = fx?.badge || "CRACKING FOUR! +4";
      badgeClass = "four";
      comm = fx?.commentary || COMMENTARY.four[0];
    } else {
      window.soundFX.batHit();
      const fx = window.gplFX?.burstRun(scored);
      badgeText = fx?.badge || `+${scored} RUN${scored > 1 ? "S" : ""}`;
      badgeClass = "win";
      comm = fx?.commentary || COMMENTARY.run[0];
    }

    // Every 3 streak earns a Free Hit on next ball
    state.freeHit = state.streak > 0 && state.streak % 3 === 0;
  } else {
    state.streak = 0;
    if (state.freeHit) {
      state.freeHit = false;
      state.ballLog.push("0");
      window.soundFX.batHit();
      const fx = window.gplFX?.burstRun(0);
      badgeText = fx?.badge || "DOT BALL (FREE HIT SAVED YOU!)";
      badgeClass = "win";
      comm = `Answer was ${state.currentQ.answer}. ${fx?.commentary || "Free Hit kept your stumps safe!"}`;
    } else {
      state.wickets += 1;
      state.ballLog.push("W");
      window.soundFX.wicket();
      if (window.haptic) window.haptic("out");
      const fx = window.gplFX?.burstWicket(timedOut);
      badgeText = fx?.badge || (timedOut ? "RUN OUT! (TIME UP)" : "CLEAN BOWLED!");
      badgeClass = "out";
      comm = `${fx?.commentary || COMMENTARY.out[0]} Correct answer: ${state.currentQ.answer}.`;
    }
  }

  state.ballDetails.push({
    category: state.currentQ?.category || "MENTAL MATH",
    prompt: state.currentQ?.prompt || "",
    answer: state.currentQ?.answer,
    hint: state.currentQ?.hint || "",
    correct: isCorrect,
    timeMs: Math.max(0, Math.round(elapsedMs || 0)),
  });

  let levelUpMsg = "";
  if (window.updateSkillOnBall) {
    const delta = window.updateSkillOnBall(isCorrect, state.streak);
    if (delta > 0) {
      const lvl = window.getPlayerLevel();
      levelUpMsg = `Level ${lvl} Unlocked`;
    }
  }

  updateHUD();
  const scoreEl = el("score-display");
  if (scoreEl) {
    scoreEl.classList.remove("bump");
    void scoreEl.offsetWidth;
    scoreEl.classList.add("bump");
  }
  const streakPill = el("streak-display")?.closest(".stat-pill");
  if (streakPill) streakPill.classList.toggle("streak-hot", state.streak >= 3);
  el("ticker-text").textContent = comm;

  const badge = el("result-badge");
  badge.textContent = badgeText;
  badge.className = `result-badge ${badgeClass} fx-pop`;

  const sb = document.querySelector(".scoreboard");
  if (sb) {
    sb.classList.remove("fx-wicket");
    if (!isCorrect && !state.freeHit && badgeClass === "out") {
      void sb.offsetWidth;
      sb.classList.add("fx-wicket");
    }
  }

  const lvlPill = el("level-up-pill");
  if (lvlPill) {
    lvlPill.textContent = levelUpMsg;
    lvlPill.classList.toggle("hidden", !levelUpMsg);
  }

  el("result-commentary").textContent = comm;

  const coachLabel = el("coach-result-label");
  if (coachLabel) {
    coachLabel.textContent = isCorrect ? "Coach Ganit • Shortcut" : "Coach Ganit • How to solve";
  }

  const parts = String(state.currentQ.hint || "")
    .split(" | ")
    .map((s) => s.trim())
    .filter(Boolean);
  el("trick-text").innerHTML =
    parts.length > 1
      ? `<div class="trick-step-list">${parts
          .map(
            (step, idx) =>
              `<div class="trick-mini-step"><span class="trick-mini-num">${idx + 1}.</span><span>${escapeHtml(step)}</span></div>`
          )
          .join("")}</div>`
      : escapeHtml(parts[0] || "");

  showPhase("result");
  window.gplSutra?.onShotOutcome(badgeClass, runs);

  // Check if match ended immediately (target chased, all out, or overs done)
  const { isOver } = getMatchOutcome();

  el("next-ball-btn").textContent = isOver ? "See Match Summary →" : "Next Ball →";
}

function nextStep() {
  const { won, isOver } = getMatchOutcome();

  if (isOver) {
    endMatch(won);
  } else {
    showPhase("shot");
    if (state.freeHit) {
      showFreeHitPopup();
    }
  }
}

function renderSummaryStickman(isVictory) {
  if (isVictory) {
    return `
      <svg viewBox="0 0 120 110" width="96" height="88" class="stickman-svg victory">
        <g class="trophy-group">
          <path d="M48 16 H72 L69 32 C68 38 64 41 60 41 C56 41 52 38 51 32 Z" fill="#E3B23C" stroke="#17211B" stroke-width="1.8"/>
          <path d="M48 19 C42 19 41 28 48 29" fill="none" stroke="#17211B" stroke-width="2" stroke-linecap="round"/>
          <path d="M72 19 C78 19 79 28 72 29" fill="none" stroke="#17211B" stroke-width="2" stroke-linecap="round"/>
          <line x1="60" y1="41" x2="60" y2="48" stroke="#17211B" stroke-width="2.5"/>
          <rect x="52" y="48" width="16" height="4" rx="2" fill="#17211B"/>
        </g>
        <circle cx="60" cy="56" r="8" fill="#1F6B45" stroke="#17211B" stroke-width="2.2"/>
        <line x1="60" y1="64" x2="60" y2="85" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
        <path d="M60 70 L45 55 L50 32" fill="none" stroke="#1F6B45" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M60 70 L75 55 L70 32" fill="none" stroke="#1F6B45" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M60 85 L48 103" fill="none" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
        <path d="M60 85 L72 103" fill="none" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 120 110" width="96" height="88" class="stickman-svg defeat">
      <circle cx="56" cy="40" r="8" fill="#A8322D" stroke="#17211B" stroke-width="2.2"/>
      <line x1="56" y1="48" x2="56" y2="75" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
      <path d="M56 56 L38 48 L32 36" fill="none" stroke="#1F6B45" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M56 56 L72 68" fill="none" stroke="#17211B" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="72" y1="68" x2="78" y2="100" stroke="#E3B23C" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M56 75 L46 102" fill="none" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
      <path d="M56 75 L66 102" fill="none" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
}

function getSummaryCopy(modeKey, won, runs, ballsFaced, wicketsLeft, target) {
  if (modeKey === "endless" || target === null) {
    if (runs > 0) {
      return {
        isVictory: true,
        verdict: "NET SESSION COMPLETE",
        sub: `Scored ${runs} runs across ${ballsFaced} ball(s) in Net Practice.`,
        quote: "Sharp net session! Ready to test your speed in T5?",
      };
    }
    return {
      isVictory: false,
      verdict: "WARM-UP COMPLETE",
      sub: `Faced ${ballsFaced} ball(s) in Net Practice.`,
      quote: "Just getting your eye in — tap Play Again to dial in!",
    };
  }

  const shortBy = Math.max(1, target - runs);
  if (modeKey === "superover") {
    if (won) {
      return {
        isVictory: true,
        verdict: "VICTORY",
        sub: `Chased ${target} in the Super Over with ${wicketsLeft} wicket(s) in hand!`,
        quote: "Ice-cold Super Over finish! The trophy is yours!",
      };
    }
    return {
      isVictory: false,
      verdict: "BETTER LUCK NEXT TIME",
      sub: `Fell ${shortBy} run(s) short of ${target} in the Super Over.`,
      quote: "Tough Super Over — I'll be back stronger next over!",
    };
  }

  // T5 Chase
  if (won) {
    return {
      isVictory: true,
      verdict: "VICTORY",
      sub: `Chased ${target} in T5 with ${wicketsLeft} wicket(s) in hand!`,
      quote: "Clinical 5-over chase! That trophy is yours!",
    };
  }
  return {
    isVictory: false,
    verdict: "BETTER LUCK NEXT TIME",
    sub: `Fell ${shortBy} run(s) short of ${target} in T5.`,
    quote: "Great fight in T5 — we'll come back stronger next match!",
  };
}

function mapCategoryToTrickIndex(category) {
  const c = String(category || "").toUpperCase();
  if (c.includes("×11") || c.includes("X11")) return 0;
  if (c.includes("SQUARE") && !c.includes("ROOT") && !c.includes("√")) return 1;
  if (c.includes("×25") || c.includes("×15") || c.includes("×125") || c.includes("×99") || c.includes("MISSING") || c.includes("PATTERN")) return 1;
  if (c.includes("NIKHILAM") || c.includes("ABOVE-100")) return 2;
  if (c.includes("(A−B)") || c.includes("A-B")) return 3;
  if (c.includes("GST") || c.includes("PERCENT") || c.includes("CASHBACK") || c.includes("OFF") || c.includes("PROFIT") || c.includes("TAPRI") || c.includes("CRORE") || c.includes("RATIO")) return 4;
  if (c.includes("VEDIC SUTRA")) return 5;
  if (c.includes("√") || c.includes("ROOT") && !c.includes("∛")) return 6;
  if (c.includes("∛") || c.includes("SHAKUNTALA")) return 7;
  if (c.includes("VANDE BHARAT") || c.includes("CRICKET") || c.includes("BATTING")) return 8;
  if (c.includes("CROSSWISE")) return 9;
  return 0;
}

function buildSummaryCoachInsight(ballDetails, tricksList) {
  if (!Array.isArray(ballDetails) || !ballDetails.length) return null;
  const groups = new Map();
  for (const b of ballDetails) {
    const idx = mapCategoryToTrickIndex(b.category);
    const title = tricksList[idx]?.title || b.category;
    const entry = groups.get(idx) || { idx, title, total: 0, correct: 0, misses: 0, totalMs: 0 };
    entry.total += 1;
    if (b.correct) entry.correct += 1;
    else entry.misses += 1;
    entry.totalMs += Number(b.timeMs) || 0;
    groups.set(idx, entry);
  }

  const list = Array.from(groups.values()).map((g) => ({
    ...g,
    acc: g.total ? g.correct / g.total : 0,
    avgSec: g.total ? (g.totalMs / g.total / 1000).toFixed(1) : "0.0",
  }));

  const strengths = list
    .filter((g) => g.correct > 0)
    .sort((a, b) => b.acc - a.acc || Number(a.avgSec) - Number(b.avgSec));
  const weaknesses = list
    .filter((g) => g.misses > 0)
    .sort((a, b) => b.misses - a.misses || a.acc - b.acc || Number(b.avgSec) - Number(a.avgSec));

  return {
    strongest: strengths[0] || null,
    weakest: weaknesses.slice(0, 2),
  };
}

async function endMatch(won) {
  const mode = MODES[state.modeKey];
  const { sr, acc } = calcRates();

  await recordCompletedMatchIfNeeded(won);
  await renderBestScores();

  const copy = getSummaryCopy(
    state.modeKey,
    Boolean(won),
    state.runs,
    state.ballsFaced,
    Math.max(0, mode.wickets - state.wickets),
    mode.target
  );
  const isVictory = copy.isVictory;
  const verdictEl = el("summary-verdict");
  const subEl = el("summary-sub");
  const stickEl = el("summary-stickman");
  const quoteEl = el("summary-quote");
  const screenEl = screens.summary;

  screenEl.classList.toggle("is-victory", isVictory);
  screenEl.classList.toggle("is-defeat", !isVictory);
  verdictEl.classList.toggle("win", isVictory);
  verdictEl.classList.toggle("loss", !isVictory);

  if (stickEl) stickEl.innerHTML = renderSummaryStickman(isVictory);
  verdictEl.textContent = copy.verdict;
  subEl.textContent = copy.sub;
  if (quoteEl) quoteEl.textContent = copy.quote;

  el("sum-runs").textContent = state.runs;
  el("sum-sr").textContent = sr;
  el("sum-acc").textContent = `${acc}%`;
  el("sum-sixes").textContent = state.boundaries;

  const coachEl = el("summary-coach");
  if (coachEl) {
    const insight = buildSummaryCoachInsight(state.ballDetails, TRICKS_DATA);
    if (!insight) {
      coachEl.classList.add("hidden");
      coachEl.innerHTML = "";
    } else {
      const rowsHtml = [];
      if (insight.strongest) {
        rowsHtml.push(
          `<div class="summary-coach-row strength"><strong>Strongest at:</strong> ${escapeHtml(insight.strongest.title)} (${insight.strongest.correct}/${insight.strongest.total} • ${insight.strongest.avgSec}s avg)</div>`
        );
      }
      if (insight.weakest.length) {
        const names = insight.weakest.map((w) => `${escapeHtml(w.title)} (${w.correct}/${w.total})`).join(", ");
        rowsHtml.push(
          `<div class="summary-coach-row focus"><strong>Needs practice:</strong> ${names}</div>`
        );
        rowsHtml.push(
          `<div class="summary-coach-actions">${insight.weakest
            .map(
              (w) =>
                `<button type="button" class="summary-practice-btn" data-trick-idx="${w.idx}">Practice ${escapeHtml(w.title)} →</button>`
            )
            .join("")}</div>`
        );
      } else if (insight.strongest) {
        rowsHtml.push(
          `<div class="summary-coach-row"><strong>Coach Ganit:</strong> Clean sheet! Step up to harder shots or review advanced sutras in Tricks.</div>`
        );
      }
      coachEl.innerHTML = `<div class="summary-coach-head">Coach Ganit • Session Breakdown</div>${rowsHtml.join("")}`;
      coachEl.classList.remove("hidden");
    }
  }

  showScreen("summary");

  if (isVictory) {
    if (window.haptic) window.haptic("win");
    if (window.soundFX) window.soundFX.six();
    if (window.gplFX?.burstVictory) window.gplFX.burstVictory();
  } else {
    if (window.haptic) window.haptic("out");
  }
}

// --- Event Listeners ---
document.querySelectorAll(".mode-card").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (window.haptic) window.haptic("tap");
    startMatch(btn.dataset.mode);
  });
});

document.querySelectorAll(".shot-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (window.haptic) window.haptic("tap");
    chooseShot(Number(btn.dataset.tier));
  });
});

el("answer-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  submitAnswer();
});
const ALLOWED_NAV_KEYS = new Set([
  "Backspace",
  "Delete",
  "Tab",
  "Escape",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

el("answer-input")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.keyCode === 13) {
    e.preventDefault();
    e.stopPropagation();
    submitAnswer();
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || ALLOWED_NAV_KEYS.has(e.key)) {
    return;
  }
  if (!/^[0-9]$/.test(e.key)) {
    e.preventDefault();
  }
});

el("answer-input")?.addEventListener("input", (e) => {
  const cleaned = e.target.value.replace(/\D+/g, "");
  if (e.target.value !== cleaned) {
    e.target.value = cleaned;
  }
});
el("next-ball-btn").addEventListener("click", nextStep);
el("play-again-btn").addEventListener("click", () => startMatch(state.modeKey));
el("change-mode-btn").addEventListener("click", () => goHome(false));
el("home-btn").addEventListener("click", () => {
  goHome(false);
});
el("brand-home-btn").addEventListener("click", () => {
  if (!screens.start.classList.contains("hidden")) return;
  goHome(false);
});

window.addEventListener("popstate", () => {
  if (screens.start.classList.contains("hidden")) {
    goHome(true);
  }
});

el("stay-in-game-btn")?.addEventListener("click", cancelExitModal);
el("close-exit-btn")?.addEventListener("click", cancelExitModal);
el("exit-modal")?.addEventListener("click", (e) => {
  if (e.target === el("exit-modal")) cancelExitModal();
});
el("confirm-exit-btn")?.addEventListener("click", () => {
  el("exit-modal").classList.add("hidden");
  const fromPop = pendingPopExit;
  pendingPopExit = false;
  performGoHome(fromPop);
});

if (window.location.hash === "#play") {
  history.replaceState({ screen: "start" }, "", window.location.pathname);
}

el("numpad").addEventListener("pointerdown", (e) => {
  if (e.target.closest(".num-key")) {
    e.preventDefault(); // Keep current focus/keyboard state stable without blur/re-open
  }
});

el("numpad").addEventListener("click", (e) => {
  const btn = e.target.closest(".num-key");
  if (!btn) return;
  const key = btn.dataset.key;
  if (key === "enter") {
    submitAnswer();
    return;
  }
  const input = el("answer-input");
  if (key === "back") {
    input.value = input.value.slice(0, -1);
  } else if (key === "-") {
    if (!input.value.startsWith("-")) input.value = "-" + input.value;
  } else {
    input.value += key;
  }
});

document.addEventListener("keydown", (e) => {
  if (screens.game.classList.contains("hidden")) return;

  if (state.phase === "shot") {
    if (e.key === "1") { e.preventDefault(); chooseShot(1); }
    if (e.key === "2") { e.preventDefault(); chooseShot(2); }
    if (e.key === "3") { e.preventDefault(); chooseShot(3); }
  } else if (state.phase === "question") {
    if (e.key === "Enter") {
      e.preventDefault();
      submitAnswer();
    }
  } else if (state.phase === "result") {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      nextStep();
    }
  }
});

// Music toggle
const musicBtn = el("music-toggle");
if (musicBtn && window.soundFX) {
  musicBtn.classList.toggle("is-muted", !window.soundFX.musicEnabled);
  musicBtn.addEventListener("click", () => {
    const on = window.soundFX.toggleMusic();
    musicBtn.classList.toggle("is-muted", !on);
  });
}

const TRICKS_DATA = [
  {
    title: "Multiply Any 2-Digit by 11",
    tier: "1–2 RUNS",
    example: "54 × 11",
    coach: "Split the digits, add them, and drop the sum right in the middle!",
    steps: [
      { label: "Step 1", text: "Take the two digits of 54 → 5 and 4." },
      { label: "Step 2", text: "Add them together: 5 + 4 = 9." },
      { label: "Answer", text: "Place 9 in the middle → 594. (If sum ≥ 10, carry 1 left!)", final: true },
    ],
    practice: {
      prompt: "Your turn! What is 63 × 11?",
      options: [683, 693, 703],
      answer: 693,
      praise: "Boom! 6+3=9 right in the middle → 693. Pure timing.",
    },
  },
  {
    title: "Squares (Ends in 5) & ×25 / ×15",
    tier: "1–2 RUNS",
    example: "65² & 36 × 25",
    coach: "Convert ×25 into ÷4 × 100, and square numbers ending in 5 with n×(n+1)!",
    steps: [
      { label: "Step 1", text: "For 65²: multiply 6 × (6+1) = 42, then append 25 → 4225." },
      { label: "Step 2", text: "For 36 × 25: divide 36 ÷ 4 = 9, then ×100 → 900." },
      { label: "Answer", text: "For ×15: take ×10 plus half of it (e.g. 24×15 = 240+120 = 360).", final: true },
    ],
    practice: {
      prompt: "Quick single! What is 75²?",
      options: [5425, 5625, 5825],
      answer: 5625,
      praise: "7 × 8 = 56, append 25 → 5625. Effortless!",
    },
  },
  {
    title: "Vedic Nikhilam (Near 100)",
    tier: "4 RUNS",
    example: "94 × 97",
    coach: "Don't multiply 94 × 97 directly—just use how far each is below 100!",
    steps: [
      { label: "Step 1", text: "Find deficits from 100: 94 is -6, 97 is -3." },
      { label: "Step 2", text: "Cross-subtract for the left half: 94 − 3 = 91." },
      { label: "Answer", text: "Multiply deficits for the right half: 6 × 3 = 18 → 9118.", final: true },
    ],
    practice: {
      prompt: "Try one! 95 × 96 = ?",
      options: [9120, 9020, 9220],
      answer: 9120,
      praise: "Cracking four! 95−4=91 and 5×4=20 → 9120.",
    },
  },
  {
    title: "Difference of Squares",
    tier: "4 RUNS",
    example: "47 × 53",
    coach: "Spot the midpoint! Both numbers sit the exact same distance from 50.",
    steps: [
      { label: "Step 1", text: "Midpoint is 50, distance is 3 → (50 − 3)(50 + 3)." },
      { label: "Step 2", text: "Use a² − b²: 50² − 3² = 2500 − 9." },
      { label: "Answer", text: "Subtract 9 → 2491 in two seconds!", final: true },
    ],
    practice: {
      prompt: "Quick! 38 × 42 = ?",
      options: [1596, 1586, 1604],
      answer: 1596,
      praise: "Spot on! 40² − 2² = 1600 − 4 = 1596.",
    },
  },
  {
    title: "Percentages, GST & Profit",
    tier: "4 RUNS",
    example: "₹500 + 18% GST",
    coach: "Break tricky percentages into 10% + 5% + 1% blocks in seconds!",
    steps: [
      { label: "Step 1", text: "Find 10% (shift decimal left): 10% of ₹500 = ₹50." },
      { label: "Step 2", text: "8% = 10% − 2% (₹50 − ₹10 = ₹40), so 18% = ₹90." },
      { label: "Answer", text: "Add to base bill: ₹500 + ₹90 = ₹590.", final: true },
    ],
    practice: {
      prompt: "₹800 bill + 18% GST = ?",
      options: [924, 944, 964],
      answer: 944,
      praise: "10% is ₹80, 8% is ₹64 → ₹800 + ₹144 = ₹944!",
    },
  },
  {
    title: "Same Tens, Units Sum to 10",
    tier: "6 RUNS",
    example: "73 × 77",
    coach: "When the tens digit matches and ones add to 10, this Vedic sutra is pure magic.",
    steps: [
      { label: "Step 1", text: "Multiply tens digit by the next number: 7 × (7+1) = 56." },
      { label: "Step 2", text: "Multiply the ones digits: 3 × 7 = 21." },
      { label: "Answer", text: "Join them side by side → 5621.", final: true },
    ],
    practice: {
      prompt: "Smash this six! 64 × 66 = ?",
      options: [4224, 4124, 4214],
      answer: 4224,
      praise: "MAXIMUM! 6×7=42 and 4×6=24 → 4224.",
    },
  },
  {
    title: "Fast Square Roots (√)",
    tier: "6 RUNS",
    example: "√3,136",
    coach: "Use the last digit pair + the X5² midpoint to lock both digits!",
    steps: [
      { label: "Step 1", text: "Ends in 6 → unit digit is 4 or 6." },
      { label: "Step 2", text: "Drop last 2 digits (31): between 5²(25) & 6²(36) → tens digit 5." },
      { label: "Answer", text: "Midpoint 55² = 3025. Since 3136 > 3025, pick larger (6) → 56!", final: true },
    ],
    practice: {
      prompt: "What is √2,304?",
      options: [42, 48, 52],
      answer: 48,
      praise: "45² = 2025; 2304 is larger, ends in 4 → 48!",
    },
  },
  {
    title: "Shakuntala Devi Cube Roots",
    tier: "6 RUNS",
    example: "∛19,683",
    coach: "You only need the last digit and the leading digits before the last 3!",
    steps: [
      { label: "Step 1", text: "Ends in 3 → unit digit is 7 (since 7³ = 343 ends in 3)." },
      { label: "Step 2", text: "Drop last 3 digits → 19 sits between 2³(8) and 3³(27) → tens digit 2." },
      { label: "Answer", text: "Combine tens (2) and units (7) → 27!", final: true },
    ],
    practice: {
      prompt: "Find ∛15,625 (hint: ends in 5!)",
      options: [25, 35, 15],
      answer: 25,
      praise: "Spot on! 15 sits between 2³(8) and 3³(27), ends in 5 → 25.",
    },
  },
  {
    title: "Train Speed (km/h → m/s)",
    tier: "6 RUNS",
    example: "90 km/h → ? m/s",
    coach: "For Vande Bharat questions, remember the magic fraction 5/18!",
    steps: [
      { label: "Step 1", text: "Divide km/h by 18: 90 ÷ 18 = 5." },
      { label: "Step 2", text: "Multiply by 5 → 5 × 5 = 25 m/s." },
      { label: "Answer", text: "Multiply m/s by seconds to get total meters covered!", final: true },
    ],
    practice: {
      prompt: "72 km/h in m/s = ?",
      options: [18, 20, 24],
      answer: 20,
      praise: "72 ÷ 18 = 4, 4 × 5 = 20 m/s. You're ready for the crease.",
    },
  },
  {
    title: "Vedic Crosswise (2×2)",
    tier: "6 RUNS",
    example: "34 × 26",
    coach: "Urdhva Tiryak: multiply vertically, crosswise, then vertically with carries!",
    steps: [
      { label: "Step 1", text: "Units: 4 × 6 = 24 → keep 4, carry 2." },
      { label: "Step 2", text: "Cross: (3×6) + (4×2) = 18 + 8 = 26 + 2 = 28 → keep 8, carry 2." },
      { label: "Answer", text: "Tens: (3×2) + 2 = 8 → combine 884!", final: true },
    ],
    practice: {
      prompt: "Try crosswise: 23 × 14 = ?",
      options: [312, 322, 332],
      answer: 322,
      praise: "3×4=12 (2, c1); (8+3)+1=12 (2, c1); 2+1=3 → 322!",
    },
  },
];

let activeTricks = [];
let activeTrickFilter = "1";
let trickIndex = 0;
let trickTouchStartX = 0;

function getSlideLevel(t) {
  if (t.level) return Number(t.level);
  if (String(t.tier).includes("6")) return 3;
  if (String(t.tier).includes("4")) return 2;
  return 1;
}

function buildPracticeOptions(answer) {
  const ans = Number(answer);
  const offsets = [-12, -10, -4, -2, 2, 4, 8, 10, 12];
  const set = new Set([ans]);
  while (set.size < 3) {
    const off = offsets[Math.floor(Math.random() * offsets.length)];
    const cand = Math.max(1, ans + off);
    if (cand !== ans) set.add(cand);
  }
  return Array.from(set).sort((a, b) => a - b);
}

function generateDynamicPractice(level, category = "", excludePrompt = "") {
  const tier = [1, 2, 3].includes(Number(level)) ? Number(level) : 1;
  if (category && typeof window.generateQuestionForCategory === "function") {
    const q = window.generateQuestionForCategory(tier, category, excludePrompt);
    return {
      prompt: `${q.prompt} = ?`,
      options: buildPracticeOptions(q.answer),
      answer: q.answer,
      praise: `Spot on! ${q.hint.split(" | ").pop() || `Answer is ${q.answer}`}.`,
    };
  }
  if (typeof window.generateQuestion === "function") {
    const q = window.generateQuestion(tier);
    return {
      prompt: `${q.prompt} = ?`,
      options: buildPracticeOptions(q.answer),
      answer: q.answer,
      praise: `Spot on! ${q.hint.split(" | ").pop() || `Answer is ${q.answer}`}.`,
    };
  }
  const a = 12 + Math.floor(Math.random() * 40);
  return {
    prompt: `${a} × 11 = ?`,
    options: buildPracticeOptions(a * 11),
    answer: a * 11,
    praise: `Clean! ${a} × 11 = ${a * 11}.`,
  };
}

function buildTargetedRemediationSlides(missedBalls) {
  if (!Array.isArray(missedBalls) || !missedBalls.length) return [];
  const seen = new Set();
  const slides = [];
  for (const b of missedBalls) {
    const key = `${b.category}:${b.prompt}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const idx = mapCategoryToTrickIndex(b.category);
    const refTrick = TRICKS_DATA[idx] || TRICKS_DATA[0];
    const lvl = getSlideLevel(refTrick);
    const parts = String(b.hint || "")
      .split(" | ")
      .map((s) => s.trim())
      .filter(Boolean);
    const steps = parts.length
      ? parts.map((text, i) => ({
          label: i === parts.length - 1 ? "Answer" : `Step ${i + 1}`,
          text,
          final: i === parts.length - 1,
        }))
      : refTrick.steps;

    slides.push({
      title: `${b.category} • Remediation`,
      category: b.category,
      tier: "MISSED BALL",
      level: lvl,
      example: b.prompt || refTrick.example,
      coach: `You missed "${b.prompt}". Walk through this shortcut, then drill a fresh one below!`,
      steps,
      practice: generateDynamicPractice(lvl, b.category, b.prompt),
      targeted: true,
    });
    if (slides.length >= 4) break;
  }
  return slides;
}

function buildTrickTrack() {
  const track = el("trick-track");
  if (!track) return;
  track.innerHTML = activeTricks
    .map(
      (t, idx) => `
    <div class="trick-slide-card ${idx === trickIndex ? "active" : ""}" data-slide="${idx}">
      <div class="trick-title-row">
        <div class="trick-title">${escapeHtml(t.title)}</div>
        <span class="trick-tier-pill">${escapeHtml(t.aiGenerated ? "AI • " + t.tier : t.tier)}</span>
      </div>
      <div class="trick-example">${escapeHtml(t.example)}</div>
      <div class="trick-steps">
        ${t.steps
          .map(
            (s) => `
          <div class="trick-step ${s.final ? "final" : ""}">
            <span class="trick-step-num">${escapeHtml(s.label)}</span>
            <span>${escapeHtml(s.text)}</span>
          </div>`
          )
          .join("")}
      </div>
      <div class="trick-practice">
        <div class="practice-header">
          <div class="practice-label">TRY IT: ${escapeHtml(t.practice.prompt)}</div>
          <button class="practice-refresh-btn" type="button" data-refresh-idx="${idx}">New Q ↻</button>
        </div>
        <div class="practice-options">
          ${t.practice.options
            .map(
              (opt) =>
                `<button class="practice-opt" type="button" data-val="${Number(opt)}">${Number(opt)}</button>`
            )
            .join("")}
        </div>
      </div>
    </div>`
    )
    .join("");
}

function updateTrickDeck() {
  const t = activeTricks[trickIndex] || TRICKS_DATA[0];
  const counterEl = el("trick-counter");
  const speechEl = el("coach-speech");
  const coachBar = el("coach-bar");
  const progressBar = el("tour-progress-bar");
  const nextBtn = el("trick-next-btn");
  const prevBtn = el("trick-prev-btn");
  const track = el("trick-track");

  if (counterEl) counterEl.textContent = `Trick ${trickIndex + 1} of ${activeTricks.length}`;
  if (speechEl) speechEl.textContent = t.coach;
  if (coachBar) coachBar.classList.remove("celebrate", "oops");
  if (progressBar) {
    progressBar.style.width = `${Math.round(((trickIndex + 1) / Math.max(1, activeTricks.length)) * 100)}%`;
  }
  if (prevBtn) {
    prevBtn.disabled = trickIndex === 0;
    prevBtn.style.visibility = trickIndex === 0 ? "hidden" : "visible";
  }
  if (nextBtn) {
    nextBtn.textContent = trickIndex === activeTricks.length - 1 ? "Done — Let's Play" : "Next →";
  }

  if (track) {
    track.classList.remove("dragging");
    track.style.transform = `translate3d(-${trickIndex * 100}%, 0, 0)`;
    track.querySelectorAll(".trick-slide-card").forEach((c, idx) => {
      c.classList.toggle("active", idx === trickIndex);
    });
  }

  const dotsEl = el("trick-dots");
  if (dotsEl) {
    dotsEl.innerHTML = activeTricks
      .map(
        (_, idx) =>
          `<button class="trick-dot ${idx === trickIndex ? "active" : ""}" type="button" data-idx="${idx}" aria-label="Trick ${idx + 1}"></button>`
      )
      .join("");
  }
}

const TRICK_LEVEL_LABELS = {
  "1": "Novice • Level 1",
  "2": "Pro • Level 2",
  "3": "Master • Level 3",
  targeted: "Targeted • Missed Balls",
};

let trickSolvedSet = new Set();

function updateTrickXpPill() {
  const pill = el("trick-xp-pill");
  if (!pill) return;
  const total = Math.max(1, activeTricks.length);
  const solved = trickSolvedSet.size;
  pill.textContent = `${solved}/${total} Solved • ${solved * 10} XP`;
}

function generateLevelTrickDeck(level, count = 10) {
  const lvl = [1, 2, 3].includes(Number(level)) ? Number(level) : 1;
  const tierLabel = lvl === 1 ? "NOVICE" : lvl === 2 ? "PRO" : "MASTER";
  const deck = [];
  const seenPrompts = new Set();

  for (let i = 0; i < count * 4 && deck.length < count; i++) {
    if (typeof window.generateQuestion !== "function") break;
    const q = window.generateQuestion(lvl);
    if (!q || seenPrompts.has(q.prompt)) continue;
    seenPrompts.add(q.prompt);

    const parts = String(q.hint || "")
      .split(" | ")
      .map((s) => s.trim())
      .filter(Boolean);
    const steps = parts.length
      ? parts.map((text, idx) => ({
          label: idx === parts.length - 1 ? "Answer" : `Step ${idx + 1}`,
          text,
          final: idx === parts.length - 1,
        }))
      : [{ label: "Answer", text: String(q.answer), final: true }];

    const idx = mapCategoryToTrickIndex(q.category);
    const refTrick = TRICKS_DATA[idx] || TRICKS_DATA[0];
    deck.push({
      title: `${q.category}`,
      category: q.category,
      tier: `${tierLabel} • L${lvl}`,
      level: lvl,
      example: q.prompt,
      coach: refTrick.coach,
      steps,
      practice: generateDynamicPractice(lvl, q.category, q.prompt),
    });
  }

  return deck.length ? deck : TRICKS_DATA.slice(0, count);
}

function showTrickLevelPicker(subText) {
  const picker = el("trick-level-picker");
  const deckView = el("trick-deck-view");
  const subEl = el("trick-picker-sub");
  if (subEl && subText) subEl.textContent = subText;
  document.querySelectorAll(".trick-rank-card").forEach((c) => {
    c.classList.toggle("selected", c.dataset.level === String(activeTrickFilter));
  });
  picker?.classList.remove("hidden");
  deckView?.classList.add("hidden");
}

function showTrickDeckView() {
  el("trick-level-picker")?.classList.add("hidden");
  el("trick-deck-view")?.classList.remove("hidden");
}

function syncLevelPills(levelKey, hintText) {
  const rankLabel = el("trick-rank-label");
  if (rankLabel) {
    rankLabel.textContent = TRICK_LEVEL_LABELS[String(levelKey)] || "Novice • Level 1";
  }
  const counterEl = el("trick-counter");
  if (counterEl && hintText) counterEl.textContent = hintText;
  document.querySelectorAll(".trick-rank-card").forEach((c) => {
    c.classList.toggle("selected", c.dataset.level === String(levelKey));
  });
}

function fetchAiTricksInBackground(mode, level, missedBalls) {
  if (typeof fetch !== "function") return;
  fetch("/_g/c", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode,
      level: Number(level) || 1,
      missed: (missedBalls || []).map((m) => ({
        category: m.category,
        prompt: m.prompt,
        answer: m.answer,
        hint: m.hint,
      })),
    }),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data?.aiGenerated || !Array.isArray(data.tricks) || !data.tricks.length) return;
      const modal = el("tricks-modal");
      if (!modal || modal.classList.contains("hidden")) return;
      if (mode === "remediate" && activeTrickFilter !== "targeted") return;
      if (mode === "level" && String(activeTrickFilter) !== String(level)) return;
      const targetLen = mode === "remediate" ? Math.max(activeTricks.length, data.tricks.length) : 10;
      activeTricks = [...data.tricks, ...activeTricks].slice(0, targetLen);
      trickIndex = Math.min(trickIndex, activeTricks.length - 1);
      buildTrickTrack();
      updateTrickDeck();
    })
    .catch(() => {});
}

function applyTrickLevel(levelKey, { missedBalls = null, hintText = "" } = {}) {
  activeTrickFilter = String(levelKey);
  trickIndex = 0;
  trickSolvedSet = new Set();

  if (levelKey === "targeted" && Array.isArray(missedBalls) && missedBalls.length) {
    activeTricks = buildTargetedRemediationSlides(missedBalls);
    syncLevelPills("targeted", hintText);
    updateTrickXpPill();
    showTrickDeckView();
    buildTrickTrack();
    updateTrickDeck();
    fetchAiTricksInBackground("remediate", 2, missedBalls);
    return;
  }

  const lvl = Number(levelKey) || 1;
  activeTricks = generateLevelTrickDeck(lvl, 10);
  syncLevelPills(String(lvl), hintText);
  updateTrickXpPill();
  showTrickDeckView();
  buildTrickTrack();
  updateTrickDeck();
  fetchAiTricksInBackground("level", lvl, null);
}

function popModalFromOrigin(modal, triggerEl) {
  const card = modal?.querySelector(".modal-card");
  if (!card || !triggerEl?.getBoundingClientRect) return;
  const r = triggerEl.getBoundingClientRect();
  const ox = Math.round(r.left + r.width / 2 - window.innerWidth / 2);
  const oy = Math.round(r.top + r.height / 2 - window.innerHeight / 2);
  card.style.setProperty("--ox", `${ox}px`);
  card.style.setProperty("--oy", `${oy}px`);
  card.classList.remove("pop-from-origin");
  void card.offsetWidth;
  card.classList.add("pop-from-origin");
}

function openTricksModal(e, options = {}) {
  if (!screens.game.classList.contains("hidden") && state.phase === "question") return;
  const modal = el("tricks-modal");
  if (!modal) return;
  if (typeof window.gplCloseOverlays === "function") window.gplCloseOverlays("tricks-modal");

  if (options && Array.isArray(options.missedBalls) && options.missedBalls.length) {
    applyTrickLevel("targeted", { missedBalls: options.missedBalls });
  } else if (user && window.gplBackend) {
    const cachedPerf = window.gplBackend.getCachedPerformanceSummary?.();
    const recLvl = cachedPerf?.recommendedLevel || 1;
    applyTrickLevel(String(recLvl));
    window.gplBackend.getPlayerPerformanceSummary?.().then((freshPerf) => {
      if (!freshPerf || modal.classList.contains("hidden") || activeTrickFilter === "targeted") return;
      if (!cachedPerf || freshPerf.recommendedLevel !== recLvl) {
        applyTrickLevel(String(freshPerf.recommendedLevel));
      }
    });
  } else {
    let savedGuestLevel = null;
    try {
      savedGuestLevel = localStorage.getItem("gpl_guest_trick_level");
    } catch {}
    if (savedGuestLevel && ["1", "2", "3"].includes(savedGuestLevel)) {
      applyTrickLevel(savedGuestLevel);
    } else {
      activeTrickFilter = "1";
      syncLevelPills("1");
      updateTrickXpPill();
      showTrickLevelPicker("First time here? Pick the level you want to train at (10 fresh drills):");
    }
  }

  popModalFromOrigin(modal, e?.currentTarget);
  modal.classList.remove("hidden");
}

el("summary-coach")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".summary-practice-btn");
  if (!btn) return;
  const targetIdx = Number(btn.dataset.trickIdx);
  const missedForTopic = state.ballDetails.filter(
    (b) => !b.correct && mapCategoryToTrickIndex(b.category) === targetIdx
  );
  const allMissed = state.ballDetails.filter((b) => !b.correct);
  openTricksModal(e, {
    missedBalls: missedForTopic.length ? missedForTopic : allMissed,
  });
});

function closeTricksModal() {
  const modal = el("tricks-modal");
  if (modal) modal.classList.add("hidden");
}

function stepTrick(delta, { allowCloseOnEnd = true } = {}) {
  if (delta < 0 && trickIndex === 0) return;
  if (delta > 0 && trickIndex >= activeTricks.length - 1) {
    if (allowCloseOnEnd) closeTricksModal();
    return;
  }
  trickIndex += delta;
  updateTrickDeck();
}

el("trick-rank-btn")?.addEventListener("click", () => {
  const picker = el("trick-level-picker");
  if (!picker) return;
  if (picker.classList.contains("hidden")) {
    showTrickLevelPicker("Switch level — each rank loads 10 fresh tricks & drills:");
  } else {
    showTrickDeckView();
  }
});

el("trick-level-picker")?.addEventListener("click", (e) => {
  const card = e.target.closest(".trick-rank-card");
  if (!card) return;
  const lvl = card.dataset.level || "1";
  if (!user) {
    try {
      localStorage.setItem("gpl_guest_trick_level", lvl);
    } catch {}
  }
  applyTrickLevel(lvl);
});

el("how-to-btn")?.addEventListener("click", openTricksModal);
el("home-mascot")?.addEventListener("click", openTricksModal);
bindModalDismiss("tricks-modal", "close-modal-btn");
el("trick-prev-btn")?.addEventListener("click", () => stepTrick(-1));
el("trick-next-btn")?.addEventListener("click", () => stepTrick(1));

el("trick-track")?.addEventListener("click", (e) => {
  const refreshBtn = e.target.closest(".practice-refresh-btn");
  if (refreshBtn) {
    const rIdx = Number(refreshBtn.dataset.refreshIdx);
    const slideItem = activeTricks[rIdx];
    if (slideItem) {
      const prevPrompt = String(slideItem.practice?.prompt || "").replace(/\s*=\s*\?$/, "");
      slideItem.practice = generateDynamicPractice(
        getSlideLevel(slideItem),
        slideItem.category || slideItem.title,
        prevPrompt
      );
      buildTrickTrack();
      updateTrickDeck();
    }
    return;
  }
  const optBtn = e.target.closest(".practice-opt");
  if (!optBtn) return;
  const slide = optBtn.closest(".trick-slide-card");
  const idx = slide ? Number(slide.dataset.slide) : trickIndex;
  const t = activeTricks[idx];
  if (!t) return;
  const val = Number(optBtn.dataset.val);
  const coachBar = el("coach-bar");
  const speechEl = el("coach-speech");

  slide.querySelectorAll(".practice-opt").forEach((b) => b.classList.remove("correct", "wrong"));

  if (val === t.practice.answer) {
    optBtn.classList.add("correct");
    trickSolvedSet.add(idx);
    updateTrickXpPill();
    if (window.soundFX) window.soundFX.four();
    if (coachBar) {
      coachBar.classList.remove("oops");
      coachBar.classList.add("celebrate");
    }
    if (speechEl) speechEl.textContent = t.practice.praise;
    window.gplSutra?.onTricksFeedback("celebrate");
  } else {
    optBtn.classList.add("wrong");
    if (coachBar) {
      coachBar.classList.remove("celebrate");
      coachBar.classList.add("oops");
    }
    if (speechEl) speechEl.textContent = `Not quite! Follow Step 1 & Step 2 above and try again!`;
    window.gplSutra?.onTricksFeedback("oops");
  }
});

el("trick-dots")?.addEventListener("click", (e) => {
  const dot = e.target.closest(".trick-dot");
  if (!dot) return;
  const nextIdx = Number(dot.dataset.idx);
  if (nextIdx === trickIndex) return;
  trickIndex = nextIdx;
  updateTrickDeck();
});

el("trick-stage")?.addEventListener(
  "touchstart",
  (e) => {
    trickTouchStartX = e.changedTouches[0].clientX;
    el("trick-track")?.classList.add("dragging");
  },
  { passive: true }
);
el("trick-stage")?.addEventListener(
  "touchmove",
  (e) => {
    const track = el("trick-track");
    const stage = el("trick-stage");
    if (!track || !stage) return;
    const dx = e.changedTouches[0].clientX - trickTouchStartX;
    const pctOffset = (dx / stage.clientWidth) * 100;
    track.style.transform = `translateX(calc(-${trickIndex * 100}% + ${pctOffset}%))`;
  },
  { passive: true }
);
el("trick-stage")?.addEventListener(
  "touchend",
  (e) => {
    const dx = e.changedTouches[0].clientX - trickTouchStartX;
    if (Math.abs(dx) > 45) {
      if (dx < 0 && trickIndex < activeTricks.length - 1) {
        trickIndex += 1;
      } else if (dx > 0 && trickIndex > 0) {
        trickIndex -= 1;
      }
    }
    updateTrickDeck();
  },
  { passive: true }
);

document.addEventListener("keydown", (e) => {
  const modal = el("tricks-modal");
  if (!modal || modal.classList.contains("hidden")) return;
  if (e.key === "ArrowRight") stepTrick(1, { allowCloseOnEnd: false });
  if (e.key === "ArrowLeft") stepTrick(-1, { allowCloseOnEnd: false });
  if (e.key === "Escape") closeTricksModal();
});

// --- Auth & Leaderboard UI ---
let isSignUpMode = false;

function getDisplayName(user) {
  if (!user) return "Guest";
  const meta = user.user_metadata || {};
  return meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "Player");
}

let user = null;
let pendingAvatarUrl = "";

function closeUserMenu() {
  const menu = el("user-menu");
  const authBtn = el("auth-btn");
  if (menu) menu.classList.add("hidden");
  if (authBtn) authBtn.setAttribute("aria-expanded", "false");
}

function applyHeaderProfile(name, avatarUrl) {
  const authBtn = el("auth-btn");
  const authLabel = authBtn?.querySelector("span:last-child");
  const headerAvatar = el("header-avatar");
  const headerIcon = el("header-user-icon");
  const safeUrl = safeAvatarUrl(avatarUrl);

  if (authLabel) authLabel.textContent = name;
  if (headerAvatar && headerIcon) {
    if (safeUrl) {
      headerAvatar.innerHTML = `<img src="${escapeHtml(safeUrl)}" alt="" referrerpolicy="no-referrer" />`;
      headerAvatar.classList.remove("hidden");
      headerIcon.classList.add("hidden");
    } else {
      headerAvatar.innerHTML = "";
      headerAvatar.classList.add("hidden");
      headerIcon.classList.remove("hidden");
    }
  }
}

function parseAndValidatePhone(rawInput, countryIso, dialCode) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) {
    return { valid: false, error: "Phone number is required." };
  }
  if (!/^[0-9+\s().-]+$/.test(trimmed)) {
    return { valid: false, error: "Use only digits, spaces, brackets, or hyphens." };
  }

  if (window.libphonenumber?.parsePhoneNumberFromString) {
    const parsed = window.libphonenumber.parsePhoneNumberFromString(trimmed, countryIso || "IN");
    if (!parsed || !parsed.isValid()) {
      const hint = countryIso === "IN" ? " (10-digit Indian mobile number)" : "";
      return { valid: false, error: `Enter a valid phone number for ${countryIso || "IN"}${hint}.` };
    }
    return { valid: true, e164: parsed.number };
  }

  const digits = trimmed.replace(/\D/g, "");
  if (countryIso === "IN") {
    const localDigits = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
    if (!/^[6-9]\d{9}$/.test(localDigits)) {
      return { valid: false, error: "Enter a valid 10-digit Indian mobile number." };
    }
    return { valid: true, e164: `+91${localDigits}` };
  }

  if (digits.length < 7 || digits.length > 15) {
    return { valid: false, error: "Enter a valid phone number." };
  }
  return { valid: true, e164: trimmed.startsWith("+") ? `+${digits}` : `${dialCode || "+91"}${digits}` };
}

function populateProfileForm(profile) {
  if (!profile) return;
  pendingAvatarUrl = safeAvatarUrl(profile.avatarUrl);
  const avatarEl = el("profile-avatar");
  if (avatarEl) avatarEl.innerHTML = renderAvatarMarkup(pendingAvatarUrl, profile.displayName);
  el("profile-avatar-remove")?.classList.toggle("hidden", !pendingAvatarUrl);
  if (el("profile-name-input")) el("profile-name-input").value = profile.displayName || "";
  if (el("profile-email-input")) el("profile-email-input").value = profile.email || "";

  const countrySel = el("profile-country-code");
  const phoneInput = el("profile-phone-input");
  const rawPhone = String(profile.phone || "").trim();
  if (countrySel && phoneInput) {
    if (rawPhone && window.libphonenumber?.parsePhoneNumberFromString) {
      const parsed = window.libphonenumber.parsePhoneNumberFromString(rawPhone, "IN");
      if (parsed && parsed.country && countrySel.querySelector(`option[value="${parsed.country}"]`)) {
        countrySel.value = parsed.country;
        phoneInput.value = parsed.nationalNumber || rawPhone;
      } else {
        countrySel.value = "IN";
        phoneInput.value = rawPhone;
      }
    } else {
      countrySel.value = "IN";
      phoneInput.value = rawPhone.startsWith("+91") ? rawPhone.slice(3).trim() : rawPhone;
    }
  }
  el("profile-save-status")?.classList.add("hidden");
}

async function updateAuthUI(u) {
  user = u;
  const authBtn = el("auth-btn");
  const statusBar = document.querySelector(".account-status");
  const statusText = el("account-status-text");
  const statusAction = el("account-status-action");
  const authLabel = authBtn?.querySelector("span:last-child");
  closeUserMenu();
  if (statusBar) statusBar.classList.toggle("hidden", Boolean(user));

  if (user) {
    const cachedProfile = window.gplBackend?.getCachedProfile ? window.gplBackend.getCachedProfile() : null;
    const meta = user.user_metadata || {};
    const fallbackName =
      cachedProfile?.displayName || meta.full_name || meta.name || (user.email ? user.email.split("@")[0] : "Player");
    const fallbackAvatar = cachedProfile?.avatarUrl || meta.avatar_url || meta.picture || "";
    applyHeaderProfile(fallbackName, fallbackAvatar);
    statusText.textContent = `Signed in as ${fallbackName} (cloud sync active)`;
    statusAction.textContent = "Edit Profile";
    el("auth-logged-out-view").classList.add("hidden");
    el("auth-logged-in-view").classList.remove("hidden");
    el("auth-modal-title").textContent = "Player Profile";
    populateProfileForm({
      displayName: fallbackName,
      email: user.email || "",
      phone: "",
      avatarUrl: fallbackAvatar,
    });

    if (window.gplBackend?.getProfile) {
      const profile = await window.gplBackend.getProfile();
      if (profile && user && user.id === u.id) {
        applyHeaderProfile(profile.displayName, profile.avatarUrl);
        statusText.textContent = `Signed in as ${profile.displayName} (cloud sync active)`;
        populateProfileForm(profile);
      }
    }
  } else {
    if (authLabel) authLabel.textContent = "Sign In";
    el("header-avatar")?.classList.add("hidden");
    el("header-user-icon")?.classList.remove("hidden");
    statusText.textContent = "Playing as Guest (scores saved on this device)";
    statusAction.textContent = "Sign in with Google / Email";
    el("auth-logged-out-view").classList.remove("hidden");
    el("auth-logged-in-view").classList.add("hidden");
    el("auth-modal-title").textContent = "Player Sign In";
  }

  renderBestScores();
  maybeStartPlatformTour(user ? user.id : "guest");
}

function openAuthModal() {
  closeUserMenu();
  el("auth-error").classList.add("hidden");
  el("profile-save-status")?.classList.add("hidden");
  if (user && window.gplBackend?.getCachedProfile) {
    populateProfileForm(window.gplBackend.getCachedProfile());
  } else {
    initGoogleGIS();
  }
  el("auth-modal").classList.remove("hidden");
  if (user && window.gplBackend?.getProfile) {
    window.gplBackend.getProfile().then((p) => {
      if (p && !el("auth-modal")?.classList.contains("hidden")) {
        populateProfileForm(p);
      }
    });
  }
}

function closeAuthModal() {
  el("auth-modal").classList.add("hidden");
}

function showAuthError(msg) {
  const errEl = el("auth-error");
  errEl.textContent = msg;
  errEl.classList.remove("hidden");
}

el("auth-btn").addEventListener("click", (e) => {
  e.stopPropagation();
  if (!user) {
    openAuthModal();
    return;
  }
  const menu = el("user-menu");
  if (!menu) return;
  const willOpen = menu.classList.contains("hidden");
  menu.classList.toggle("hidden", !willOpen);
  el("auth-btn")?.setAttribute("aria-expanded", String(willOpen));
});

document.addEventListener("click", (e) => {
  if (!e.target.closest(".user-menu-wrap")) {
    closeUserMenu();
  }
});

el("menu-profile-btn")?.addEventListener("click", openAuthModal);

el("menu-logout-btn")?.addEventListener("click", async () => {
  closeUserMenu();
  await window.gplBackend.signOut();
  updateAuthUI(null);
  closeAuthModal();
});

el("account-status-action").addEventListener("click", openAuthModal);
bindModalDismiss("auth-modal", "close-auth-btn", "continue-guest-btn");

el("toggle-auth-mode-btn").addEventListener("click", () => {
  isSignUpMode = !isSignUpMode;
  el("auth-name").classList.toggle("hidden", !isSignUpMode);
  el("email-submit-btn").textContent = isSignUpMode
    ? "Create Account with Email"
    : "Sign In with Email";
  el("toggle-auth-mode-btn").textContent = isSignUpMode
    ? "Already have an account? Sign in"
    : "New here? Create an account";
  el("auth-error").classList.add("hidden");
});

let gisInitialized = false;
let gisNonce = "";

async function buildGisNonce() {
  const arr = new Uint8Array(16);
  if (window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(arr);
  }
  const raw = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
  if (!window.crypto?.subtle) return { raw: "", hashed: "" };
  const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

async function initGoogleGIS() {
  const clientId = window.GPL_CONFIG?.GOOGLE_CLIENT_ID;
  const slot = el("google-gis-slot");
  const fallbackBtn = el("google-signin-btn");
  if (!clientId || !slot || !window.google?.accounts?.id || gisInitialized) return;

  gisInitialized = true;
  const { raw, hashed } = await buildGisNonce();
  gisNonce = raw;

  window.google.accounts.id.initialize({
    client_id: clientId,
    ...(hashed ? { nonce: hashed } : {}),
    callback: async (response) => {
      try {
        await window.gplBackend.signInWithGoogleIdToken(response.credential, gisNonce);
        closeAuthModal();
      } catch (err) {
        showAuthError(err?.message || "Google sign-in failed.");
      }
    },
  });

  slot.innerHTML = "";
  window.google.accounts.id.renderButton(slot, {
    type: "standard",
    theme: "outline",
    size: "large",
    text: "continue_with",
    shape: "rectangular",
    width: Math.min(340, Math.max(240, window.innerWidth - 88)),
  });
  slot.classList.remove("hidden");
  fallbackBtn?.classList.add("hidden");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLandingGsapScroll, { once: true });
} else {
  initLandingGsapScroll();
}

window.addEventListener("load", () => {
  try {
    initGoogleGIS();
  } catch (_e) {}
});

// Landing-only GSAP + ScrollTrigger sequence (disabled during matches & reduced motion)
let landingTriggers = [];

window.syncLandingScrollTriggers = function (isStartScreen) {
  if (!landingTriggers.length) return;
  landingTriggers.forEach((st) => {
    if (isStartScreen) st.enable();
    else st.disable();
  });
  if (isStartScreen && window.ScrollTrigger) {
    window.ScrollTrigger.refresh();
  }
};

function initLandingGsapScroll() {
  document.body.classList.toggle("on-landing", !screens.start?.classList.contains("hidden"));

  const scrollFill = el("landing-scroll-fill");
  let scrollTicking = false;
  function updateLandingHeaderScroll() {
    scrollTicking = false;
    const onLanding = document.body.classList.contains("on-landing");
    if (!onLanding) {
      document.body.classList.remove("is-scrolled");
      return;
    }
    const y = window.scrollY || window.pageYOffset || 0;
    document.body.classList.toggle("is-scrolled", y > 12);
    if (scrollFill) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, y / maxScroll));
      scrollFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateLandingHeaderScroll);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateLandingHeaderScroll, { passive: true });
  updateLandingHeaderScroll();

  document.querySelectorAll("[data-landing-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.landingMode;
      if (mode) startMatch(mode);
    });
  });

  let done = false;
  document.querySelectorAll(".board .opts button").forEach((b) => {
    b.addEventListener("click", () => {
      const board = el("hero-demo-board");
      const badge = el("hero-board-badge");
      const msg = el("msg");
      const ok = b.textContent.trim() === "9118";

      document.querySelectorAll(".board .opts button").forEach((btn) => {
        btn.classList.remove("opt-correct", "opt-wrong");
      });

      if (ok) {
        b.classList.add("opt-correct");
        board?.classList.remove("is-wrong");
        board?.classList.add("is-correct");
        if (badge) {
          badge.textContent = "FOUR! +4 RUNS";
          badge.className = "hero-board-badge win";
        }
        if (!done) {
          done = true;
          if (el("score")) el("score").textContent = "4 runs";
        }
      } else {
        b.classList.add("opt-wrong");
        board?.classList.remove("is-correct");
        board?.classList.add("is-wrong");
        if (badge) {
          badge.textContent = "BOWLED! TRY AGAIN";
          badge.className = "hero-board-badge loss";
        }
      }

      if (msg) {
        msg.textContent = ok
          ? "Four! Scroll down to see the shortcut."
          : "Missed. Check how far 94 and 97 are from 100.";
      }
      if (
        window.gsap &&
        !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      ) {
        window.gsap.fromTo(
          ".board",
          ok ? { scale: 1.04 } : { x: -10 },
          { scale: 1, x: 0, duration: 0.45, ease: "elastic.out(1,.45)" }
        );
      }
    });
  });

  const steps = Array.from(document.querySelectorAll(".story .step"));
  const eqEl = el("story-live-eq");
  const eqLabels = ["94 × 97", "94 − 3 = 91", "6 × 3 = 18", "9118 • FOUR!"];

  function syncStoryHints(p) {
    const stageIdx = p > 0.78 ? 3 : p > 0.5 ? 2 : p > 0.2 ? 1 : 0;
    if (eqEl) eqEl.textContent = eqLabels[stageIdx];
    steps.forEach((s, i) => {
      const active = stageIdx >= i;
      s.classList.toggle("on", active);
      if (document.body.classList.contains("js")) {
        s.style.opacity = active ? "1" : "0.22";
        s.style.transform = active ? "translateY(0)" : "translateY(14px)";
      }
    });
  }

  const landing3D = window.initLanding3D
    ? window.initLanding3D({ onFrame: syncStoryHints })
    : null;

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
      document.body.classList.add("js");

      window.gsap.set(steps, { opacity: 0.22, y: 14 });
      const storyTrigger = window.ScrollTrigger.create({
        trigger: ".story",
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (landing3D) {
            landing3D.setTargetProgress(self.progress);
          } else {
            syncStoryHints(self.progress);
          }
        },
      });

      const cardsTween = window.gsap.from(".modes .card", {
        y: 18,
        opacity: 0,
        stagger: 0.08,
        duration: 0.45,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: { trigger: ".modes .cards", start: "top 92%", once: true },
      });
      landingTriggers.push(storyTrigger);
      if (cardsTween.scrollTrigger) landingTriggers.push(cardsTween.scrollTrigger);
      return () => document.body.classList.remove("js");
    });
  }

  if (screens.start?.classList.contains("hidden")) {
    window.syncLandingScrollTriggers(false);
  }
}

el("google-signin-btn").addEventListener("click", async () => {
  try {
    await window.gplBackend.signInWithGoogle();
  } catch (err) {
    showAuthError(err.message || "Google sign-in failed.");
  }
});

el("email-auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  el("auth-error").classList.add("hidden");
  const email = el("auth-email").value.trim();
  const password = el("auth-password").value;
  const name = el("auth-name").value.trim();

  try {
    if (isSignUpMode) {
      const res = await window.gplBackend.signUpWithEmail(email, password, name);
      if (res?.user && !res.session) {
        showAuthError("Check your email to confirm your account, then sign in.");
        return;
      }
    } else {
      await window.gplBackend.signInWithEmail(email, password);
    }
    closeAuthModal();
  } catch (err) {
    showAuthError(err.message || "Authentication failed.");
  }
});

el("profile-avatar-file")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 128;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const minDim = Math.min(img.width, img.height);
      const sx = (img.width - minDim) / 2;
      const sy = (img.height - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
      pendingAvatarUrl = canvas.toDataURL("image/jpeg", 0.78);
      const avatarEl = el("profile-avatar");
      const nameVal = el("profile-name-input")?.value.trim() || "Player";
      if (avatarEl) avatarEl.innerHTML = renderAvatarMarkup(pendingAvatarUrl, nameVal);
      el("profile-avatar-remove")?.classList.remove("hidden");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

el("profile-avatar-remove")?.addEventListener("click", () => {
  pendingAvatarUrl = "";
  const fileInput = el("profile-avatar-file");
  if (fileInput) fileInput.value = "";
  const nameVal = el("profile-name-input")?.value.trim() || "Player";
  const avatarEl = el("profile-avatar");
  if (avatarEl) avatarEl.innerHTML = renderAvatarMarkup("", nameVal);
  el("profile-avatar-remove")?.classList.add("hidden");
});

let profileStatusTimer = null;

function showProfileStatus(type, message, autoHideMs = 0) {
  const statusEl = el("profile-save-status");
  if (!statusEl) return;
  if (profileStatusTimer) {
    clearTimeout(profileStatusTimer);
    profileStatusTimer = null;
  }
  statusEl.className = `profile-save-status ${type}`;
  statusEl.textContent = message;
  statusEl.classList.remove("hidden");
  requestAnimationFrame(() => statusEl.classList.add("visible"));

  if (autoHideMs > 0) {
    profileStatusTimer = setTimeout(() => {
      statusEl.classList.remove("visible");
      profileStatusTimer = setTimeout(() => {
        statusEl.classList.add("hidden");
        profileStatusTimer = null;
      }, 320);
    }, autoHideMs);
  }
}

el("profile-form")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const displayName = el("profile-name-input")?.value.trim() || "Player";
  const countrySel = el("profile-country-code");
  const countryIso = countrySel?.value || "IN";
  const dialCode = countrySel?.selectedOptions?.[0]?.dataset?.dial || "+91";
  const rawPhone = el("profile-phone-input")?.value || "";

  const phoneCheck = parseAndValidatePhone(rawPhone, countryIso, dialCode);
  if (!phoneCheck.valid) {
    showProfileStatus("err", phoneCheck.error);
    el("profile-phone-input")?.focus();
    return;
  }

  try {
    const saved = window.gplBackend.updateProfile({
      displayName,
      phone: phoneCheck.e164,
      avatarUrl: pendingAvatarUrl,
    });
    applyHeaderProfile(saved.displayName, saved.avatarUrl);
    el("account-status-text").textContent = `Signed in as ${saved.displayName} (cloud sync active)`;
    showProfileStatus("ok", "✓ Saved successfully", 3200);
    saved.syncPromise?.catch((err) => {
      showProfileStatus("err", err?.message || "Sync failed — please try again.");
    });
  } catch (err) {
    showProfileStatus("err", err?.message || "Could not save profile.");
  }
});

function leaderboardRowsKey(rows) {
  return (rows || [])
    .slice(0, 10)
    .map((r, idx) => `${Number(r.rank) || idx + 1}:${r.userId || ""}:${r.name || ""}:${r.avatarUrl || ""}:${Number(r.runs) || 0}:${r.isMe ? 1 : 0}`)
    .join("|");
}

function renderLeaderboardRows(rows, animate = true) {
  const body = el("leaderboard-body");
  if (!rows.length) {
    body.innerHTML = `<div class="lb-empty">No scores recorded for this mode yet. Be the first!</div>`;
    return;
  }
  const animClass = animate ? "stagger-in" : "";
  body.innerHTML = rows
    .slice(0, 10)
    .map(
      (r, idx) => `
      <div class="lb-row ${animClass} ${r.isMe ? "me" : ""}" style="--row-i: ${idx};">
        <span class="lb-rank">#${Number(r.rank) || idx + 1}</span>
        <span class="lb-player">
          <span class="lb-avatar">${renderAvatarMarkup(r.avatarUrl, r.name)}</span>
          <span class="lb-name">${escapeHtml(r.name)}${r.isMe ? " (You)" : ""}</span>
        </span>
        <span class="lb-score">${Number(r.runs) || 0} runs</span>
      </div>`
    )
    .join("");
}

function renderLeaderboardSkeleton() {
  const body = el("leaderboard-body");
  body.innerHTML = Array.from({ length: 5 })
    .map(
      () => `
      <div class="lb-skeleton-row" aria-hidden="true">
        <span class="sk-pill sk-rank"></span>
        <span class="sk-pill sk-name"></span>
        <span class="sk-pill sk-score"></span>
      </div>`
    )
    .join("");
}

// Leaderboard
async function loadLeaderboard(modeKey) {
  const body = el("leaderboard-body");
  if (!window.gplBackend || !window.gplBackend.isConfigured()) {
    body.innerHTML = `<div class="lb-empty">Connect Supabase in <code>config.js</code> to enable the global leaderboard.</div>`;
    return;
  }

  const cached = window.gplBackend.getCachedLeaderboard(modeKey);
  const cachedKey = cached ? leaderboardRowsKey(cached.rows) : null;
  if (cached) {
    renderLeaderboardRows(cached.rows, true);
    if (cached.fresh) return;
  } else {
    renderLeaderboardSkeleton();
  }

  try {
    const rows = await window.gplBackend.getLeaderboard(modeKey);
    const activeMode = document.querySelector(".lb-tab.active")?.dataset.mode || modeKey;
    if (activeMode !== modeKey) return;
    if (cached && leaderboardRowsKey(rows) === cachedKey) return;
    renderLeaderboardRows(rows, !cached);
  } catch (err) {
    if (!cached) {
      body.innerHTML = `<div class="lb-empty">Could not load leaderboard: ${escapeHtml(err.message)}</div>`;
    }
  }
}

el("leaderboard-btn").addEventListener("click", (e) => {
  const modal = el("leaderboard-modal");
  if (typeof window.gplCloseOverlays === "function") window.gplCloseOverlays("leaderboard-modal");
  popModalFromOrigin(modal, e.currentTarget);
  modal.classList.remove("hidden");
  const activeTab = document.querySelector(".lb-tab.active");
  loadLeaderboard(activeTab ? activeTab.dataset.mode : "t5");
});

bindModalDismiss("leaderboard-modal", "close-leaderboard-btn");

document.querySelectorAll(".lb-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".lb-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    loadLeaderboard(tab.dataset.mode);
  });
});

// --- First-Time Platform Spotlight Tour (6 Guided Steps with Sutra) ---
const PLATFORM_TOUR_STEPS = [
  {
    selector: "#hero-demo-board",
    title: "Try a Live Delivery",
    desc: "Test a Vedic shortcut right here—pick the answer to hit a boundary and see how fast Ganit works.",
  },
  {
    selector: ".mode-grid",
    title: "Pick Your Match Format",
    desc: "Choose Super Over (6 balls), T5 Chase (30 balls), or Endless Net Practice to step up to the crease.",
  },
  {
    selector: "#music-toggle",
    title: "Control Background Music",
    desc: "Tap here anytime to mute or unmute the math-cricket soundtrack.",
  },
  {
    selector: "#how-to-btn",
    title: "Learn Mental Math Tricks",
    desc: "Open Tricks anytime to practice Vedic shortcuts tailored to your skill level.",
  },
  {
    selector: "#leaderboard-btn",
    title: "Global Leaderboard",
    desc: "Check how your top scores rank against other players across all three match formats.",
  },
  {
    selector: "#auth-btn",
    title: "Save Progress or Play as Guest",
    desc: "Sign in with Google or Email to sync your innings and profile—or tap Sutra anytime for quick help.",
  },
];

let platformTourIdx = 0;
let lastTourIdentity = null;

function positionPlatformTour() {
  const modal = el("platform-tour");
  if (!modal || modal.classList.contains("hidden")) return;
  const step = PLATFORM_TOUR_STEPS[platformTourIdx];
  const target = document.querySelector(step.selector);
  const spotlight = el("tour-spotlight");
  const tooltip = el("tour-tooltip");
  if (!target || !spotlight || !tooltip) return;

  let rect = target.getBoundingClientRect();
  if (rect.top < 64 || rect.bottom > window.innerHeight - 36) {
    target.scrollIntoView({ behavior: "auto", block: "center" });
    rect = target.getBoundingClientRect();
  }

  const pad = 6;
  const sx = Math.max(4, rect.left - pad);
  const sy = Math.max(4, rect.top - pad);
  spotlight.style.transform = `translate3d(${sx}px, ${sy}px, 0)`;
  spotlight.style.width = `${rect.width + pad * 2}px`;
  spotlight.style.height = `${rect.height + pad * 2}px`;

  el("tour-step-badge").textContent = `STEP ${platformTourIdx + 1} OF ${PLATFORM_TOUR_STEPS.length}`;
  el("tour-title").textContent = step.title;
  el("tour-desc").textContent = step.desc;
  el("tour-next-btn").textContent =
    platformTourIdx === PLATFORM_TOUR_STEPS.length - 1 ? "Let's Play" : "Next →";

  const tipW = tooltip.offsetWidth || 320;
  const tipH = tooltip.offsetHeight || 165;
  const left = Math.min(
    window.innerWidth - tipW - 12,
    Math.max(12, rect.left + rect.width / 2 - tipW / 2)
  );
  const spaceBelow = window.innerHeight - rect.bottom;
  const rawTop =
    spaceBelow >= tipH + 20
      ? rect.bottom + 14
      : rect.top - tipH - 14;
  const top = Math.min(window.innerHeight - tipH - 12, Math.max(12, rawTop));

  tooltip.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
}

function preventTourScroll(e) {
  if (!el("platform-tour")?.classList.contains("hidden")) {
    e.preventDefault();
  }
}

function setTourScrollLock(locked) {
  document.documentElement.classList.toggle("tour-locked", locked);
  document.body.classList.toggle("tour-locked", locked);
  if (locked) {
    window.addEventListener("wheel", preventTourScroll, { passive: false });
    window.addEventListener("touchmove", preventTourScroll, { passive: false });
  } else {
    window.removeEventListener("wheel", preventTourScroll);
    window.removeEventListener("touchmove", preventTourScroll);
  }
}

function closeAllOverlays(exceptId) {
  ["tricks-modal", "leaderboard-modal", "auth-modal", "profile-modal", "exit-modal", "user-menu"].forEach((id) => {
    if (id !== exceptId) el(id)?.classList.add("hidden");
  });
  if (exceptId !== "platform-tour") {
    const tour = el("platform-tour");
    if (tour && !tour.classList.contains("hidden")) {
      tour.classList.add("hidden");
      setTourScrollLock(false);
    }
  }
}
window.gplCloseOverlays = closeAllOverlays;

window.startPlatformTour = function () {
  closeAllOverlays("platform-tour");
  if (screens.start.classList.contains("hidden")) {
    showScreen("start");
  }
  platformTourIdx = 0;
  el("platform-tour")?.classList.remove("hidden");
  setTourScrollLock(true);
  requestAnimationFrame(positionPlatformTour);
};

function finishPlatformTour() {
  el("platform-tour")?.classList.add("hidden");
  setTourScrollLock(false);
  window.gplBackend?.markTourCompleted();
}

async function maybeStartPlatformTour(identity) {
  if (lastTourIdentity === identity) return;
  lastTourIdentity = identity;
  if (screens.start.classList.contains("hidden")) return;

  const done = window.gplBackend
    ? await window.gplBackend.hasCompletedTour()
    : false;
  if (done || screens.start.classList.contains("hidden")) return;

  closeAllOverlays("platform-tour");
  platformTourIdx = 0;
  el("platform-tour")?.classList.remove("hidden");
  setTourScrollLock(true);
  requestAnimationFrame(positionPlatformTour);
}

el("tour-next-btn")?.addEventListener("click", () => {
  if (platformTourIdx >= PLATFORM_TOUR_STEPS.length - 1) {
    finishPlatformTour();
  } else {
    platformTourIdx += 1;
    positionPlatformTour();
  }
});
el("tour-skip-btn")?.addEventListener("click", finishPlatformTour);
window.addEventListener("resize", positionPlatformTour);

// Init
if (window.gplBackend) {
  window.gplBackend.initAuth(updateAuthUI);
  setTimeout(() => window.gplBackend.prefetchLeaderboards(), 150);
} else {
  renderBestScores();
  maybeStartPlatformTour(user ? user.id : "guest");
}
