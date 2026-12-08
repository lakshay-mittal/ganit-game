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
  currentTier: 1,
  currentQ: null,
  timerId: null,
  startTime: 0,
  phase: "start", // start | shot | question | result | summary
};

// DOM Refs
const el = (id) => document.getElementById(id);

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
function loadBestScores() {
  try {
    return JSON.parse(localStorage.getItem("gpl_best_v1") || "{}");
  } catch {
    return {};
  }
}

function saveBestScore(modeKey, runs) {
  const best = loadBestScores();
  if (!best[modeKey] || runs > best[modeKey]) {
    best[modeKey] = runs;
    localStorage.setItem("gpl_best_v1", JSON.stringify(best));
  }
}

function renderBestScores() {
  const best = loadBestScores();
  const parts = [];
  if (best.superover) parts.push(`Super Over Best: ${best.superover}`);
  if (best.t5) parts.push(`T5 Best: ${best.t5}`);
  if (best.endless) parts.push(`Net Practice Best: ${best.endless}`);
  el("best-scores-bar").textContent = parts.length
    ? "🏅 " + parts.join("  •  ")
    : "Set your first high score!";
}

// --- Screen & Phase Helpers ---
function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.add("hidden"));
  screens[name].classList.remove("hidden");
}

function showPhase(name) {
  state.phase = name;
  Object.values(phases).forEach((p) => p.classList.add("hidden"));
  phases[name].classList.remove("hidden");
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

  showScreen("game");
  updateHUD();
  el("ticker-text").textContent = `${MODES[modeKey].name} underway! Choose your opening shot.`;
  showPhase("shot");
}

function updateHUD() {
  const mode = MODES[state.modeKey];
  el("score-display").textContent = `${state.runs}/${state.wickets}`;

  const overs = `${Math.floor(state.ballsFaced / 6)}.${state.ballsFaced % 6}`;
  el("overs-display").textContent = `(${overs} ov)`;

  if (mode.target !== null) {
    el("target-box").classList.remove("hidden");
    el("target-display").textContent = mode.target;
    const needRuns = Math.max(0, mode.target - state.runs);
    const ballsLeft = Math.max(0, mode.balls - state.ballsFaced);
    el("need-display").textContent = `${needRuns} off ${ballsLeft}b`;
  } else {
    el("target-box").classList.add("hidden");
    el("need-display").textContent = `${mode.wickets - state.wickets} wkts left`;
  }

  const sr = state.ballsFaced > 0 ? Math.round((state.runs / state.ballsFaced) * 100) : 0;
  el("sr-display").textContent = sr;
  el("streak-display").textContent = `${state.streak} 🔥`;

  const banner = el("status-banner");
  if (state.freeHit) {
    banner.textContent = "⚡ FREE HIT! You can't get out on this ball — swing for a SIX!";
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }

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
  state.currentQ = window.generateQuestion(tier);

  const cfg = TIER_CONFIG[tier];
  el("q-category").textContent = state.currentQ.category;
  el("q-reward").textContent = `Playing for ${cfg.label}`;
  el("q-prompt").textContent = state.currentQ.prompt;

  const input = el("answer-input");
  input.value = "";
  showPhase("question");
  setTimeout(() => input.focus(), 20);

  startTimer(cfg.timeMs);
}

function startTimer(durationMs) {
  clearInterval(state.timerId);
  state.startTime = performance.now();
  const bar = el("timer-bar");
  bar.classList.remove("urgent");
  bar.style.width = "100%";

  state.timerId = setInterval(() => {
    const elapsed = performance.now() - state.startTime;
    const pct = Math.max(0, 100 - (elapsed / durationMs) * 100);
    bar.style.width = `${pct}%`;
    if (pct < 30) bar.classList.add("urgent");
    if (elapsed >= durationMs) {
      clearInterval(state.timerId);
      handleBallOutcome(false, true, elapsed);
    }
  }, 50);
}

function submitAnswer() {
  if (state.phase !== "question") return;
  const raw = el("answer-input").value.trim();
  if (!raw) return;

  clearInterval(state.timerId);
  const elapsed = performance.now() - state.startTime;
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
      badgeText = "MAXIMUM! +6";
      badgeClass = "six";
      comm = COMMENTARY.six[Math.floor(Math.random() * COMMENTARY.six.length)];
    } else if (scored === 4) {
      window.soundFX.four();
      badgeText = "CRACKING FOUR! +4";
      badgeClass = "four";
      comm = COMMENTARY.four[Math.floor(Math.random() * COMMENTARY.four.length)];
    } else {
      window.soundFX.batHit();
      badgeText = `+${scored} RUN${scored > 1 ? "S" : ""}`;
      badgeClass = "win";
      comm = COMMENTARY.run[Math.floor(Math.random() * COMMENTARY.run.length)];
    }

    // Every 3 streak earns a Free Hit on next ball
    state.freeHit = state.streak > 0 && state.streak % 3 === 0;
  } else {
    state.streak = 0;
    if (state.freeHit) {
      state.freeHit = false;
      state.ballLog.push("0");
      window.soundFX.batHit();
      badgeText = "DOT BALL (FREE HIT SAVED YOU!)";
      badgeClass = "win";
      comm = `Answer was ${state.currentQ.answer}. Free Hit kept your stumps safe!`;
    } else {
      state.wickets += 1;
      state.ballLog.push("W");
      window.soundFX.wicket();
      badgeText = timedOut ? "RUN OUT! (TIME UP)" : "BOWLED! WICKET!";
      badgeClass = "out";
      const line = COMMENTARY.out[Math.floor(Math.random() * COMMENTARY.out.length)];
      comm = `${line} Correct answer: ${state.currentQ.answer}.`;
    }
  }

  updateHUD();
  el("ticker-text").textContent = comm;

  const badge = el("result-badge");
  badge.textContent = badgeText;
  badge.className = `result-badge ${badgeClass}`;
  el("result-commentary").textContent = comm;
  el("trick-text").textContent = state.currentQ.hint;

  showPhase("result");

  // Check if match ended immediately (target chased, all out, or overs done)
  const mode = MODES[state.modeKey];
  const won = mode.target !== null && state.runs >= mode.target;
  const lost = state.wickets >= mode.wickets || state.ballsFaced >= mode.balls;

  el("next-ball-btn").textContent = won || lost ? "See Match Summary →" : "Next Ball →";
}

function nextStep() {
  const mode = MODES[state.modeKey];
  const won = mode.target !== null && state.runs >= mode.target;
  const lost = state.wickets >= mode.wickets || state.ballsFaced >= mode.balls;

  if (won || lost) {
    endMatch(won);
  } else {
    showPhase("shot");
  }
}

function endMatch(won) {
  saveBestScore(state.modeKey, state.runs);
  renderBestScores();

  const mode = MODES[state.modeKey];
  const sr = state.ballsFaced > 0 ? Math.round((state.runs / state.ballsFaced) * 100) : 0;
  const acc = state.ballsFaced > 0 ? Math.round((state.correctCount / state.ballsFaced) * 100) : 0;

  if (mode.target === null) {
    el("summary-verdict").textContent = `INNINGS COMPLETE! 🏏`;
    el("summary-sub").textContent = `You scored ${state.runs} runs in ${state.ballsFaced} balls.`;
  } else if (won) {
    el("summary-verdict").textContent = `VICTORY! 🏆`;
    el("summary-sub").textContent = `Chased ${mode.target} with ${mode.wickets - state.wickets} wicket(s) in hand!`;
  } else {
    el("summary-verdict").textContent = `DEFEAT 😔`;
    el("summary-sub").textContent = `Fell ${mode.target - state.runs} run(s) short of ${mode.target}.`;
  }

  el("sum-runs").textContent = state.runs;
  el("sum-sr").textContent = sr;
  el("sum-acc").textContent = `${acc}%`;
  el("sum-sixes").textContent = state.boundaries;

  showScreen("summary");
}

// --- Event Listeners ---
document.querySelectorAll(".mode-card").forEach((btn) => {
  btn.addEventListener("click", () => startMatch(btn.dataset.mode));
});

document.querySelectorAll(".shot-btn").forEach((btn) => {
  btn.addEventListener("click", () => chooseShot(Number(btn.dataset.tier)));
});

el("submit-btn").addEventListener("click", submitAnswer);
el("next-ball-btn").addEventListener("click", nextStep);
el("play-again-btn").addEventListener("click", () => startMatch(state.modeKey));
el("change-mode-btn").addEventListener("click", () => showScreen("start"));

el("numpad").addEventListener("click", (e) => {
  const btn = e.target.closest(".num-key");
  if (!btn) return;
  const key = btn.dataset.key;
  const input = el("answer-input");
  if (key === "back") {
    input.value = input.value.slice(0, -1);
  } else if (key === "-") {
    if (!input.value.startsWith("-")) input.value = "-" + input.value;
  } else {
    input.value += key;
  }
  input.focus();
});

document.addEventListener("keydown", (e) => {
  if (screens.game.classList.contains("hidden")) return;

  if (state.phase === "shot") {
    if (e.key === "1") chooseShot(1);
    if (e.key === "2") chooseShot(2);
    if (e.key === "3") chooseShot(3);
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

// Sound toggle & Tricks modal
el("sound-toggle").addEventListener("click", () => {
  window.soundFX.enabled = !window.soundFX.enabled;
  el("sound-toggle").textContent = window.soundFX.enabled ? "🔊" : "🔇";
});

el("how-to-btn").addEventListener("click", () => el("tricks-modal").classList.remove("hidden"));
el("close-modal-btn").addEventListener("click", () => el("tricks-modal").classList.add("hidden"));
el("tricks-modal").addEventListener("click", (e) => {
  if (e.target === el("tricks-modal")) el("tricks-modal").classList.add("hidden");
});

// Init
renderBestScores();
