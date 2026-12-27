// Adaptive Desi Mental Math Engine (Level 1: Rookie -> Level 2: Pro -> Level 3: Master)
// Balanced progression across Tiers 1 (1-2 Runs), 2 (4 Runs), and 3 (6 Runs).
// All answers are exact integers.

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[randInt(0, arr.length - 1)];

const SKILL_KEY = "gpl_skill_v1";
const recentPrompts = new Set();
let lastCategory = "";
let consecutiveMisses = 0;

function readSkillLevel() {
  try {
    const lvl = Number(localStorage.getItem(SKILL_KEY) || "1");
    return lvl >= 1 && lvl <= 3 ? lvl : 1;
  } catch {
    return 1;
  }
}

function writeSkillLevel(lvl) {
  try {
    localStorage.setItem(SKILL_KEY, String(lvl));
  } catch {}
}

let skillLevel = readSkillLevel();

window.getPlayerLevel = () => skillLevel;

window.updateSkillOnBall = (isCorrect, streak) => {
  let changed = 0;
  if (isCorrect) {
    consecutiveMisses = 0;
    if (skillLevel === 1 && streak >= 3) {
      skillLevel = 2;
      changed = 1;
    } else if (skillLevel === 2 && streak >= 6) {
      skillLevel = 3;
      changed = 1;
    }
  } else {
    consecutiveMisses += 1;
    if (consecutiveMisses >= 2 && skillLevel > 1) {
      skillLevel -= 1;
      consecutiveMisses = 0;
      changed = -1;
    }
  }
  if (changed !== 0) writeSkillLevel(skillLevel);
  return changed; // +1 = leveled up, -1 = eased down, 0 = unchanged
};

// --- TIER 1: 1–2 RUNS (Quick Warm-up) ---
const tier1ByLevel = {
  1: [
    () => {
      const a = randInt(2, 5);
      const b = randInt(1, 9 - a); // No carry at Level 1
      const n = a * 10 + b;
      return {
        category: "VEDIC ×11",
        prompt: `${n} × 11`,
        answer: n * 11,
        hint: `Split digits: ${a} _ ${b} | Add them: ${a}+${b}=${a + b} | Drop in middle → ${n * 11}`,
      };
    },
    () => {
      const t = randInt(2, 6);
      const n = t * 10 + 5;
      return {
        category: "VEDIC SQUARE",
        prompt: `${n}²`,
        answer: n * n,
        hint: `Tens digit is ${t}: multiply ${t} × (${t}+1) = ${t * (t + 1)} | Always append 25 at the end → ${n * n}`,
      };
    },
    () => {
      const k = randInt(3, 12);
      const n = k * 4;
      return {
        category: "SPEED ×25",
        prompt: `${n} × 25`,
        answer: n * 25,
        hint: `Shortcut: ×25 is the same as ÷4 then ×100 | ${n} ÷ 4 = ${k} → ${k} × 100 = ${n * 25}`,
      };
    },
    () => {
      const chai = randInt(2, 6);
      const samosa = randInt(2, 5);
      const total = chai * 12 + samosa * 15;
      return {
        category: "TAPRI BILL",
        prompt: `${chai} Chai (₹12) + ${samosa} Samosas (₹15) = ₹?`,
        answer: total,
        hint: `${chai}×12 (${chai * 12}) + ${samosa}×15 (${samosa * 15}) = ₹${total}`,
      };
    },
    () => {
      const pct = pick([10, 20, 25, 50]);
      const base = pick([200, 400, 600, 800, 1200]);
      const ans = (pct * base) / 100;
      return {
        category: "DESI PERCENT",
        prompt: `${pct}% of ₹${base}`,
        answer: ans,
        hint: `10% is ₹${base / 10}. Scale from there → ₹${ans}`,
      };
    },
  ],
  2: [
    () => {
      const a = randInt(4, 9);
      const b = randInt(10 - a, 9); // With carry at Level 2+
      const n = a * 10 + b;
      return {
        category: "VEDIC ×11",
        prompt: `${n} × 11`,
        answer: n * 11,
        hint: `Split ${a} _ ${b} and add: ${a}+${b}=${a + b} | Write ${((a + b) % 10)} in middle, carry 1 to ${a} → ${n * 11}`,
      };
    },
    () => {
      const t = randInt(4, 9);
      const n = t * 10 + 5;
      const sq = n * n;
      return {
        category: "REVERSE SQUARE",
        prompt: `?² = ${sq} (positive ?)`,
        answer: n,
        hint: `Ends in 25, so the root ends in 5 | ${t * (t + 1)} = ${t}×${t + 1} (pick smaller ${t}) → ${n}`,
      };
    },
    () => {
      const a = pick([12, 14, 15, 16, 18, 24]);
      const b = randInt(5, 14);
      return {
        category: "MISSING FACTOR",
        prompt: `${a} × ? = ${a * b}`,
        answer: b,
        hint: `${a * b} ÷ ${a} = ${b}`,
      };
    },
    () => {
      const pct = pick([15, 20, 25, 30]);
      const base = pick([400, 500, 600, 800, 1200]);
      const ans = (pct * base) / 100;
      return {
        category: "UPI CASHBACK",
        prompt: `${pct}% cashback on ₹? gives ₹${ans}`,
        answer: base,
        hint: `${pct}% = ₹${ans} → 100% = ₹${base}`,
      };
    },
    () => {
      const start = randInt(9, 29);
      const step = randInt(7, 17);
      const seq = [start, start + step, start + 2 * step, start + 3 * step];
      const ans = start + 4 * step;
      return {
        category: "PATTERN PULSE",
        prompt: `Next: ${seq.join(", ")}, ?`,
        answer: ans,
        hint: `Constant jump of +${step} → ${seq[3]} + ${step} = ${ans}`,
      };
    },
  ],
};
tier1ByLevel[3] = tier1ByLevel[2];

// --- TIER 2: 4 RUNS (Balanced Medium Mental Math) ---
const tier2ByLevel = {
  1: [
    () => {
      const d1 = randInt(2, 9);
      let d2 = randInt(2, 9);
      if (d1 === d2) d2 = d1 + 1;
      const a = 100 - d1;
      const b = 100 - d2;
      return {
        category: "VEDIC NIKHILAM",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Deficits from 100: ${a} is -${d1}, ${b} is -${d2} | Left half: cross-subtract ${a} − ${d2} = ${a - d2} | Right half: multiply ${d1} × ${d2} = ${String(d1 * d2).padStart(2, "0")} → ${a * b}`,
      };
    },
    () => {
      const m = pick([30, 40, 50, 60, 70, 80]);
      const d = randInt(2, 5);
      const a = m - d;
      const b = m + d;
      return {
        category: "(a−b)(a+b) TRICK",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Both are ${d} away from ${m}: (${m}−${d})(${m}+${d}) | Use a²−b²: ${m}² − ${d}² = ${m * m} − ${d * d} | Answer → ${a * b}`,
      };
    },
    () => {
      const price = pick([500, 1000, 1500, 2000, 3000]);
      const gst = (price * 18) / 100;
      return {
        category: "18% GST BILL",
        prompt: `Bill ₹${price} + 18% GST = ₹?`,
        answer: price + gst,
        hint: `10% of ₹${price} = ₹${price * 0.1}, 8% = ₹${price * 0.08} | Total GST = ₹${gst} | Add to bill: ₹${price} + ₹${gst} = ₹${price + gst}`,
      };
    },
    () => {
      const divisor = pick([4, 5, 6, 8, 10]);
      const ans = randInt(5, 16);
      const totalLakhs = divisor * ans;
      const crores = (totalLakhs / 100).toFixed(2).replace(/\.?0+$/, "");
      return {
        category: "CRORE TO LAKH",
        prompt: `₹${crores} Crore ÷ ${divisor} = ? Lakhs`,
        answer: ans,
        hint: `₹${crores} Cr = ${totalLakhs} Lakhs. ${totalLakhs} ÷ ${divisor} = ${ans} Lakhs`,
      };
    },
    () => {
      const n = randInt(18, 76);
      return {
        category: "VEDIC ×99",
        prompt: `${n} × 99`,
        answer: n * 99,
        hint: `Multiply by 100 − 1: ${n} × 100 = ${n * 100} | Subtract ${n}: ${n * 100} − ${n} = ${n * 99}`,
      };
    },
    () => {
      const overs = pick([4, 5, 6, 8]);
      const rrr = randInt(8, 15);
      const target = overs * rrr;
      return {
        category: "CRICKET CHASE",
        prompt: `Need ${target} runs in ${overs} overs. Req. Run Rate?`,
        answer: rrr,
        hint: `${target} ÷ ${overs} overs = ${rrr} runs/over`,
      };
    },
  ],
  2: [
    () => {
      const d1 = randInt(6, 14);
      let d2 = randInt(4, 12);
      if (d1 === d2) d2 = d1 + 1;
      const a = 100 - d1;
      const b = 100 - d2;
      const prod = d1 * d2;
      return {
        category: "VEDIC NIKHILAM",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Deficits from 100: -${d1} and -${d2} | Left: ${a} − ${d2} = ${a - d2}; Right: ${d1} × ${d2} = ${prod} | Carry ${Math.floor(prod / 100)} left → ${a * b}`,
      };
    },
    () => {
      const n = randInt(24, 78) * 2;
      return {
        category: "SPEED ×15",
        prompt: `${n} × 15`,
        answer: n * 15,
        hint: `×15 = ×10 plus half of that | ${n} × 10 = ${n * 10}, half is ${n * 5} | Add: ${n * 10} + ${n * 5} = ${n * 15}`,
      };
    },
    () => {
      const p1 = pick([15, 25]);
      const b1 = pick([200, 400, 600]);
      const p2 = pick([12, 20, 30]);
      const b2 = pick([200, 300, 500]);
      const v1 = (p1 * b1) / 100;
      const v2 = (p2 * b2) / 100;
      return {
        category: "DUAL % CHAIN",
        prompt: `${p1}% of ${b1} + ${p2}% of ${b2} = ?`,
        answer: v1 + v2,
        hint: `${v1} + ${v2} = ${v1 + v2}`,
      };
    },
    () => {
      const totalOvers = pick([6, 8, 10]);
      const doneOvers = pick([2, 3, 4]);
      const remOvers = totalOvers - doneOvers;
      const reqRate = randInt(9, 15);
      const scored = randInt(18, 42);
      const target = scored + remOvers * reqRate;
      return {
        category: "CRICKET EQUATION",
        prompt: `Target ${target} in ${totalOvers} ov. ${scored} off ${doneOvers} ov. Req. Rate?`,
        answer: reqRate,
        hint: `Need ${target - scored} off ${remOvers} ov → ${target - scored} ÷ ${remOvers} = ${reqRate}/ov`,
      };
    },
    () => {
      const price = pick([650, 1250, 2250, 3500]);
      const gst = (price * 18) / 100;
      return {
        category: "18% GST BILL",
        prompt: `Bill ₹${price} + 18% GST = ₹?`,
        answer: price + gst,
        hint: `10% of ₹${price} = ₹${price * 0.1}, 8% = ₹${price * 0.08} | Total GST = ₹${gst} | Add to bill: ₹${price} + ₹${gst} = ₹${price + gst}`,
      };
    },
  ],
  3: [
    () => {
      const k = randInt(3, 14);
      const n = k * 8;
      return {
        category: "SPEED ×125",
        prompt: `${n} × 125`,
        answer: n * 125,
        hint: `×125 = ÷8 then ×1000 | ${n} ÷ 8 = ${k} | Multiply by 1000 → ${k * 1000}`,
      };
    },
    () => {
      const r1 = pick([2, 3, 4]);
      const r2 = pick([3, 5, 7]);
      if (r1 === r2) return tier2ByLevel[2][0]();
      const sum = r1 + r2;
      const unit = randInt(12, 30) * 10;
      const total = sum * unit;
      const larger = Math.max(r1, r2) * unit;
      return {
        category: "RATIO SPLIT",
        prompt: `Split ₹${total} in ${r1}:${r2} ratio. Larger share?`,
        answer: larger,
        hint: `1 part = ₹${total} ÷ ${sum} = ₹${unit}. Larger (${Math.max(r1, r2)} parts) = ₹${larger}`,
      };
    },
    () => {
      const m = pick([70, 80, 90, 110, 120]);
      const d = randInt(4, 9);
      return {
        category: "(a−b)(a+b) TRICK",
        prompt: `${m - d} × ${m + d}`,
        answer: m * m - d * d,
        hint: `${m}² − ${d}² = ${m * m} − ${d * d} = ${m * m - d * d}`,
      };
    },
  ],
};

// --- TIER 3: 6 RUNS (Progressive Challenge with Crisp Shortcuts) ---
const tier3ByLevel = {
  1: [
    () => {
      const d1 = randInt(3, 9);
      const d2 = randInt(3, 9);
      const a = 100 + d1;
      const b = 100 + d2;
      return {
        category: "VEDIC ABOVE-100",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Surplus above 100: +${d1} and +${d2} | Left: ${a} + ${d2} = ${a + d2} | Right: ${d1} × ${d2} = ${String(d1 * d2).padStart(2, "0")} → ${a * b}`,
      };
    },
    () => {
      const t = randInt(3, 9);
      const u1 = randInt(2, 8);
      const u2 = 10 - u1;
      const a = t * 10 + u1;
      const b = t * 10 + u2;
      return {
        category: "VEDIC SUTRA",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Same tens (${t}), units (${u1}+${u2}=10) | Left: ${t} × (${t}+1) = ${t * (t + 1)} | Right: ${u1} × ${u2} = ${String(u1 * u2).padStart(2, "0")} → ${a * b}`,
      };
    },
    () => {
      const a = randInt(1, 4);
      const b = randInt(1, 5);
      const c = randInt(1, 9 - b);
      const n = a * 100 + b * 10 + c;
      return {
        category: "3-DIGIT ×11",
        prompt: `${n} × 11`,
        answer: n * 11,
        hint: `Multiply by 10: ${n} × 10 = ${n * 10} | Add ${n}: ${n * 10} + ${n} = ${n * 11}`,
      };
    },
    () => {
      const roots = [12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29];
      const k = pick(roots);
      const cube = k * k * k;
      const last = cube % 10;
      const mapUnit = { 1: 1, 8: 2, 7: 3, 4: 4, 5: 5, 6: 6, 3: 7, 2: 8, 9: 9 };
      const tens = Math.floor(k / 10);
      return {
        category: "SHAKUNTALA DEVI ∛",
        prompt: `∛${cube.toLocaleString("en-IN")}`,
        answer: k,
        hint: `Cube ends in ${last} → unit digit is ${mapUnit[last]} | Drop last 3 digits → ${Math.floor(cube / 1000)} is between ${tens}³(${tens ** 3}) & ${tens + 1}³(${(tens + 1) ** 3}) → tens ${tens} | Combine → ${k}`,
      };
    },
    () => {
      const mps = pick([20, 25, 30, 35]);
      const kmh = (mps * 18) / 5;
      const sec = randInt(6, 14);
      return {
        category: "VANDE BHARAT",
        prompt: `Train at ${kmh} km/h. Meters covered in ${sec}s?`,
        answer: mps * sec,
        hint: `Convert km/h to m/s using ×5/18: ${kmh} × 5/18 = ${mps} m/s | Multiply by time: ${mps} × ${sec}s = ${mps * sec} m`,
      };
    },
    () => {
      const mrp = pick([500, 1000, 1500, 2000, 3000]);
      const finalPrice = mrp * 0.72;
      return {
        category: "20% + 10% OFF",
        prompt: `MRP ₹${mrp}: 20% off, then extra 10% off = ₹?`,
        answer: finalPrice,
        hint: `After 20% off: ₹${mrp * 0.8}. Minus 10% (₹${mrp * 0.08}) → ₹${finalPrice}`,
      };
    },
  ],
  2: [
    () => {
      const d1 = randInt(10, 18);
      const d2 = randInt(10, 16);
      const a = 100 + d1;
      const b = 100 + d2;
      const prod = d1 * d2;
      return {
        category: "VEDIC ABOVE-100",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Surplus above 100: +${d1} and +${d2} | Left: ${a} + ${d2} = ${a + d2}; Right: ${d1} × ${d2} = ${prod} | Carry ${Math.floor(prod / 100)} left → ${a * b}`,
      };
    },
    () => {
      const a = randInt(4, 9);
      const b = randInt(5, 9);
      const c = randInt(4, 9);
      const n = a * 100 + b * 10 + c;
      return {
        category: "3-DIGIT ×11",
        prompt: `${n} × 11`,
        answer: n * 11,
        hint: `Split ends (${a} ... ${c}) and add neighbor pairs right-to-left | ${n}0 + ${n} (with carries) = ${n * 11}`,
      };
    },
    () => {
      const roots = [31, 32, 34, 36, 38, 41, 42, 44, 46, 48, 52, 54, 56, 58];
      const k = pick(roots);
      const cube = k * k * k;
      const last = cube % 10;
      const mapUnit = { 1: 1, 8: 2, 7: 3, 4: 4, 5: 5, 6: 6, 3: 7, 2: 8, 9: 9 };
      const tens = Math.floor(k / 10);
      return {
        category: "SHAKUNTALA DEVI ∛",
        prompt: `∛${cube.toLocaleString("en-IN")}`,
        answer: k,
        hint: `Ends in ${last} → unit digit is ${mapUnit[last]} | Drop last 3 digits → ${Math.floor(cube / 1000)} is between ${tens}³(${tens ** 3}) & ${tens + 1}³(${(tens + 1) ** 3}) → tens ${tens} | Combine → ${k}`,
      };
    },
    () => {
      const k = pick([44, 48, 52, 56, 64, 68, 72, 76, 84, 88, 92, 96]);
      const sq = k * k;
      const tens = Math.floor(k / 10);
      const mid = tens * 10 + 5;
      const lead = Math.floor(sq / 100);
      const pairMap = { 4: [2, 8], 6: [4, 6] };
      const [u1, u2] = pairMap[sq % 10] || [k % 10, k % 10];
      const cmpWord = sq < mid * mid ? "smaller" : "larger";
      return {
        category: "FAST √ROOT",
        prompt: `√${sq.toLocaleString("en-IN")}`,
        answer: k,
        hint: `Ends in ${sq % 10} → unit digit is ${u1} or ${u2} | Drop last 2 digits (${lead}): between ${tens}²(${tens * tens}) & ${tens + 1}²(${(tens + 1) ** 2}) → tens ${tens} | Midpoint ${mid}² = ${mid * mid}; ${sq.toLocaleString("en-IN")} is ${cmpWord} → pick ${k % 10} → ${k}`,
      };
    },
    () => {
      const n = pick([5, 7, 9]);
      const avg = randInt(30, 50);
      const bump = randInt(4, 8);
      const nextScore = avg + bump * (n + 1);
      return {
        category: "BATTING AVERAGE",
        prompt: `Avg of ${n} inn is ${avg}. Next scores ${nextScore}. New avg?`,
        answer: avg + bump,
        hint: `Surplus = ${nextScore - avg}. Spread across ${n + 1} inn → +${bump} → ${avg + bump}`,
      };
    },
  ],
  3: [
    () => {
      const a = randInt(34, 89);
      const b = randInt(34, 89);
      const a1 = Math.floor(a / 10), a0 = a % 10;
      const b1 = Math.floor(b / 10), b0 = b % 10;
      const cross = a1 * b0 + a0 * b1;
      return {
        category: "VEDIC CROSSWISE",
        prompt: `${a} × ${b}`,
        answer: a * b,
        hint: `Units: ${a0}×${b0}=${a0 * b0} (keep ${ (a0 * b0) % 10 }, carry ${Math.floor((a0 * b0) / 10)}) | Cross: (${a1}×${b0})+(${a0}×${b1}) = ${cross} + carry | Tens: ${a1}×${b1}=${a1 * b1} + carry → ${a * b}`,
      };
    },
    () => {
      const mps = pick([15, 20, 25, 30]);
      const kmh = (mps * 18) / 5;
      const sec = randInt(12, 22);
      const totalDist = mps * sec;
      const trainLen = pick([100, 120, 150, 180]);
      const bridgeLen = totalDist - trainLen;
      if (bridgeLen <= 40) return tier3ByLevel[2][0]();
      return {
        category: "VANDE BHARAT BRIDGE",
        prompt: `${trainLen}m train at ${kmh} km/h crosses ${bridgeLen}m bridge in ?s`,
        answer: sec,
        hint: `Total distance = ${trainLen}m + ${bridgeLen}m = ${totalDist}m | Speed: ${kmh} × 5/18 = ${mps} m/s | Time = ${totalDist} ÷ ${mps} = ${sec}s`,
      };
    },
    () => {
      const cp = pick([800, 1200, 1600, 2000, 2400]);
      const markupPct = pick([25, 40, 50]);
      const discPct = pick([10, 20]);
      const mp = cp * (1 + markupPct / 100);
      const sp = mp * (1 - discPct / 100);
      return {
        category: "PROFIT & MARKUP",
        prompt: `CP ₹${cp}, marked +${markupPct}%, then ${discPct}% off. Profit ₹?`,
        answer: sp - cp,
        hint: `MP = ₹${mp}. After ${discPct}% off, SP = ₹${sp}. Profit = ₹${sp - cp}`,
      };
    },
    () => {
      const roots = [62, 64, 67, 68, 72, 73, 74, 76, 78, 82, 84, 86, 88];
      const k = pick(roots);
      const cube = k * k * k;
      const last = cube % 10;
      const mapUnit = { 1: 1, 8: 2, 7: 3, 4: 4, 5: 5, 6: 6, 3: 7, 2: 8, 9: 9 };
      const tens = Math.floor(k / 10);
      return {
        category: "SHAKUNTALA DEVI ∛",
        prompt: `∛${cube.toLocaleString("en-IN")}`,
        answer: k,
        hint: `Ends in ${last} → unit digit is ${mapUnit[last]} | Drop last 3 digits → ${Math.floor(cube / 1000)} is between ${tens}³(${tens ** 3}) & ${tens + 1}³(${(tens + 1) ** 3}) → tens ${tens} | Combine → ${k}`,
      };
    },
  ],
};

window.generateQuestion = function (tier) {
  const byLevel = tier === 1 ? tier1ByLevel : tier === 2 ? tier2ByLevel : tier3ByLevel;
  // Blend current level (75%) with previous level (25%) for smooth progression
  const usePrev = skillLevel > 1 && Math.random() < 0.25;
  const targetLvl = usePrev ? skillLevel - 1 : skillLevel;
  const pool = byLevel[targetLvl] || byLevel[1];

  let q = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = pick(pool)();
    if (
      !recentPrompts.has(candidate.prompt) &&
      (pool.length <= 1 || candidate.category !== lastCategory || attempt > 6)
    ) {
      q = candidate;
      break;
    }
  }
  if (!q) q = pick(pool)();

  recentPrompts.add(q.prompt);
  if (recentPrompts.size > 40) {
    recentPrompts.delete(recentPrompts.values().next().value);
  }
  lastCategory = q.category;
  return q;
};

window.generateQuestionForCategory = function (tier, category, excludePrompt = "") {
  const target = String(category || "").toUpperCase().trim();
  const byLevel = tier === 1 ? tier1ByLevel : tier === 2 ? tier2ByLevel : tier3ByLevel;
  const pools = [
    ...Object.values(byLevel),
    ...Object.values(tier1ByLevel),
    ...Object.values(tier2ByLevel),
    ...Object.values(tier3ByLevel),
  ].flat();

  const matching = [];
  for (const gen of pools) {
    const sample = gen();
    if (String(sample.category || "").toUpperCase().trim() === target) {
      matching.push(gen);
    }
  }

  if (!matching.length) {
    return window.generateQuestion(tier);
  }

  for (let i = 0; i < 12; i++) {
    const cand = pick(matching)();
    if (cand.prompt !== excludePrompt) return cand;
  }
  return pick(matching)();
};
