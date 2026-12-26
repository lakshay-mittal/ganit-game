// Procedural + Non-Standard Desi Mental Math Question Engine
// Tier 1 (1-2 Runs): Fast warm-up
// Tier 2 (4 Runs): Medium mental math with clean shortcuts
// Tier 3 (6 Runs): Challenging multi-step / Vedic math, always with an instructive shortcut
// All answers are exact integers so typing is fast and unambiguous.

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[randInt(0, arr.length - 1)];

const recentPrompts = new Set();
let lastCategory = "";

// --- TIER 1: 1–2 RUNS (Warm-up Speed Math) ---
const tier1Generators = [
  () => {
    const a = randInt(2, 9);
    const b = randInt(1, 9);
    const n = a * 10 + b;
    const ans = n * 11;
    const sum = a + b;
    const hint =
      sum < 10
        ? `Put ${a}+${b}=${sum} between ${a} and ${b} → ${ans}`
        : `${a}+${b}=${sum} (carry 1 to ${a}) → ${ans}`;
    const prompt = pick([
      `${n} × 11`,
      `11 boxes with ${n} laddoos each = ?`,
      `Solve fast: ${n} × 10 + ${n}`,
    ]);
    return { category: "VEDIC ×11", prompt, answer: ans, hint };
  },

  () => {
    const t = randInt(2, 9);
    const n = t * 10 + 5;
    const sq = n * n;
    return Math.random() < 0.35
      ? {
          category: "REVERSE SQUARE",
          prompt: `?² = ${sq} (positive ?)`,
          answer: n,
          hint: `Ends in 25 → unit 5. ${t * (t + 1)} = ${t}×${t + 1} → ${n}`,
        }
      : {
          category: "VEDIC SQUARE",
          prompt: `${n}²`,
          answer: sq,
          hint: `${t} × (${t}+1) = ${t * (t + 1)}, append 25 → ${sq}`,
        };
  },

  () => {
    const k = randInt(4, 24);
    const n = k * 4;
    const ans = n * 25;
    return {
      category: "SPEED ×25",
      prompt: pick([`${n} × 25`, `? ÷ 25 = ${n}`]),
      answer: ans,
      hint: `Divide by 4 & ×100: (${n} ÷ 4) × 100 = ${k * 100}`,
    };
  },

  () => {
    const chai = randInt(3, 9);
    const samosa = randInt(2, 7);
    const total = chai * 12 + samosa * 15;
    return {
      category: "TAPRI BILL",
      prompt: `${chai} Chai (₹12) + ${samosa} Samosas (₹15) = ₹?`,
      answer: total,
      hint: `${chai}×12 (${chai * 12}) + ${samosa}×15 (${samosa * 15}) = ₹${total}`,
    };
  },

  () => {
    const a = pick([12, 14, 15, 16, 18, 24, 25]);
    const b = randInt(4, 15);
    return {
      category: "MISSING FACTOR",
      prompt: `${a} × ? = ${a * b}`,
      answer: b,
      hint: `${a * b} ÷ ${a} = ${b}`,
    };
  },

  () => {
    const pct = pick([10, 15, 20, 25, 30, 40]);
    const base = pick([200, 400, 500, 600, 800, 1200, 1600]);
    const ans = (pct * base) / 100;
    return Math.random() < 0.35
      ? {
          category: "UPI CASHBACK",
          prompt: `${pct}% cashback on ₹? gives ₹${ans}`,
          answer: base,
          hint: `${pct}% = ₹${ans} → 100% = ₹${base}`,
        }
      : {
          category: "DESI PERCENT",
          prompt: `${pct}% of ₹${base}`,
          answer: ans,
          hint: `10% is ₹${base / 10}. Scale from there → ₹${ans}`,
        };
  },

  () => {
    const start = randInt(7, 29);
    const step = randInt(6, 17);
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const ans = start + 4 * step;
    return {
      category: "PATTERN PULSE",
      prompt: `Next: ${seq.join(", ")}, ?`,
      answer: ans,
      hint: `Constant jump of +${step} → ${seq[3]} + ${step} = ${ans}`,
    };
  },
];

// --- TIER 2: 4 RUNS (Medium Mental Math) ---
const tier2Generators = [
  // Vedic Nikhilam (Wider deficits from 100)
  () => {
    const d1 = randInt(6, 16);
    let d2 = randInt(4, 14);
    if (d1 === d2) d2 = d1 + 1;
    const a = 100 - d1;
    const b = 100 - d2;
    const prod = d1 * d2;
    const left = a - d2 + Math.floor(prod / 100);
    const right = String(prod % 100).padStart(2, "0");
    return {
      category: "VEDIC NIKHILAM",
      prompt: `${a} × ${b}`,
      answer: a * b,
      hint: `Deficits -${d1}, -${d2}. Left: ${a}-${d2}=${a - d2}, Right: ${d1}×${d2}=${prod} (carry ${Math.floor(prod / 100)}) → ${left}${right}`,
    };
  },

  // Difference of squares (wider range)
  () => {
    const m = pick([40, 50, 60, 70, 80, 90, 110, 120]);
    const d = randInt(3, 9);
    const a = m - d;
    const b = m + d;
    return {
      category: "(a−b)(a+b) TRICK",
      prompt: `${a} × ${b}`,
      answer: a * b,
      hint: `Both are ${d} away from ${m}: ${m}² − ${d}² = ${m * m} − ${d * d} = ${a * b}`,
    };
  },

  // Speed ×125 or ×15
  () => {
    if (Math.random() < 0.5) {
      const k = randInt(3, 14);
      const n = k * 8;
      return {
        category: "SPEED ×125",
        prompt: `${n} × 125`,
        answer: n * 125,
        hint: `125 = 1000 ÷ 8: (${n} ÷ 8) × 1000 = ${k} × 1000 = ${n * 125}`,
      };
    }
    const n = randInt(24, 88) * 2;
    return {
      category: "SPEED ×15",
      prompt: `${n} × 15`,
      answer: n * 15,
      hint: `×10 + half: ${n * 10} + ${n * 5} = ${n * 15}`,
    };
  },

  // 18% or 28% GST on non-round bills
  () => {
    const rate = pick([18, 28]);
    const price = pick([650, 1250, 1500, 2250, 2500, 3500]);
    const gst = (price * rate) / 100;
    const total = price + gst;
    return {
      category: `${rate}% GST BILL`,
      prompt: `Bill ₹${price} + ${rate}% GST = ₹?`,
      answer: total,
      hint: `10% (${price * 0.1}) + ${rate - 10}% (${(price * (rate - 10)) / 100}) = ₹${gst} GST → ₹${total}`,
    };
  },

  // Dual-percentage chain with trickier bases (always exact integers)
  () => {
    const p1 = pick([15, 25, 35]);
    const b1 = pick([240, 360, 480, 640]);
    const p2 = pick([12, 18, 20, 30]);
    const b2 = pick([200, 300, 400, 500]);
    const v1 = (p1 * b1) / 100;
    const v2 = (p2 * b2) / 100;
    return {
      category: "DUAL % CHAIN",
      prompt: `${p1}% of ${b1} + ${p2}% of ${b2} = ?`,
      answer: v1 + v2,
      hint: `${p1}% of ${b1} = ${v1}; ${p2}% of ${b2} = ${v2} → ${v1 + v2}`,
    };
  },

  // Ratio Split
  () => {
    const r1 = pick([2, 3, 4, 5]);
    const r2 = pick([3, 5, 7]);
    if (r1 === r2) return tier2Generators[0]();
    const sum = r1 + r2;
    const unit = randInt(12, 35) * 10;
    const total = sum * unit;
    const larger = Math.max(r1, r2) * unit;
    return {
      category: "RATIO SPLIT",
      prompt: `Split ₹${total} in ${r1}:${r2} ratio. Larger share?`,
      answer: larger,
      hint: `1 part = ₹${total} ÷ ${sum} = ₹${unit}. Larger (${Math.max(r1, r2)} parts) = ₹${larger}`,
    };
  },

  // Multi-step Cricket Chase
  () => {
    const totalOvers = pick([6, 8, 10]);
    const doneOvers = pick([2, 3, 4]);
    const remOvers = totalOvers - doneOvers;
    const reqRate = randInt(9, 16);
    const scored = randInt(18, 44);
    const target = scored + remOvers * reqRate;
    return {
      category: "CRICKET EQUATION",
      prompt: `Target ${target} in ${totalOvers} ov. ${scored} off ${doneOvers} ov. Req. Rate?`,
      answer: reqRate,
      hint: `Need ${target - scored} off ${remOvers} overs → ${target - scored} ÷ ${remOvers} = ${reqRate}/ov`,
    };
  },
];

// --- TIER 3: 6 RUNS (Hard Mental Math with Clear Shortcuts) ---
const tier3Generators = [
  // Vedic Urdhva-Tiryagbhyam (2-digit × 2-digit crosswise)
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
      hint: `Left: ${a1}×${b1}=${a1 * b1}, Mid: ${a1}×${b0}+${a0}×${b1}=${cross}, Right: ${a0}×${b0}=${a0 * b0} (carry right-to-left) → ${a * b}`,
    };
  },

  // Vedic Above-100 with Carry
  () => {
    const d1 = randInt(11, 24);
    const d2 = randInt(11, 19);
    const a = 100 + d1;
    const b = 100 + d2;
    const prod = d1 * d2;
    return {
      category: "VEDIC ABOVE-100",
      prompt: `${a} × ${b}`,
      answer: a * b,
      hint: `Surplus +${d1}, +${d2}. ${a}+${d2}=${a + d2}; ${d1}×${d2}=${prod} (carry ${Math.floor(prod / 100)} left) → ${a * b}`,
    };
  },

  // 3-digit × 11 with Carries
  () => {
    const a = randInt(4, 9);
    const b = randInt(5, 9);
    const c = randInt(4, 9);
    const n = a * 100 + b * 10 + c;
    return {
      category: "3-DIGIT ×11",
      prompt: `${n} × 11`,
      answer: n * 11,
      hint: `Add neighbors right-to-left with carries: ${n}0 + ${n} = ${n * 11}`,
    };
  },

  // Shakuntala Devi Cube Root (larger 5–6 digit cubes)
  () => {
    const roots = [34, 37, 38, 42, 43, 46, 47, 48, 52, 53, 54, 56, 57, 58, 62, 63, 64, 67, 68, 72, 73, 74, 76, 78, 82, 83, 84, 86, 87, 88];
    const k = pick(roots);
    const cube = k * k * k;
    const last = cube % 10;
    const mapUnit = { 1: 1, 8: 2, 7: 3, 4: 4, 5: 5, 6: 6, 3: 7, 2: 8, 9: 9 };
    const tens = Math.floor(k / 10);
    const lead = Math.floor(cube / 1000);
    return {
      category: "SHAKUNTALA DEVI ∛",
      prompt: `∛${cube.toLocaleString("en-IN")}`,
      answer: k,
      hint: `Ends in ${last} → unit ${mapUnit[last]}. Lead ${lead} is between ${tens}³(${tens ** 3}) & ${tens + 1}³(${(tens + 1) ** 3}) → ${k}`,
    };
  },

  // 4–5 Digit Exact Square Root
  () => {
    const k = pick([64, 68, 72, 74, 76, 78, 82, 84, 86, 88, 92, 94, 96, 98, 104, 108, 112, 116]);
    const sq = k * k;
    const low = Math.floor(k / 10) * 10;
    return {
      category: "FAST √ROOT",
      prompt: `√${sq.toLocaleString("en-IN")}`,
      answer: k,
      hint: `Between ${low}²(${low * low}) & ${low + 10}²(${(low + 10) ** 2}). Compare to ${low + 5}²(${(low + 5) ** 2}), ends in ${sq % 10} → ${k}`,
    };
  },

  // Train Crossing a Platform / Bridge
  () => {
    const mps = pick([15, 20, 25, 30]);
    const kmh = (mps * 18) / 5;
    const sec = randInt(12, 24);
    const totalDist = mps * sec;
    const trainLen = pick([100, 120, 140, 150, 180]);
    const bridgeLen = totalDist - trainLen;
    if (bridgeLen <= 40) return tier3Generators[0]();
    return {
      category: "VANDE BHARAT BRIDGE",
      prompt: `${trainLen}m train at ${kmh} km/h crosses ${bridgeLen}m bridge in ?s`,
      answer: sec,
      hint: `Total dist = ${trainLen}+${bridgeLen} = ${totalDist}m. Speed = ${kmh}×5/18 = ${mps} m/s → ${totalDist} ÷ ${mps} = ${sec}s`,
    };
  },

  // Markup + Discount Profit Puzzle
  () => {
    const cp = pick([800, 1200, 1600, 2000, 2400]);
    const markupPct = pick([25, 40, 50]);
    const discPct = pick([10, 20]);
    const mp = cp * (1 + markupPct / 100);
    const sp = mp * (1 - discPct / 100);
    const profit = sp - cp;
    return {
      category: "PROFIT & MARKUP",
      prompt: `CP ₹${cp}, marked +${markupPct}%, then ${discPct}% off. Profit ₹?`,
      answer: profit,
      hint: `MP = ₹${mp}. After ${discPct}% off, SP = ₹${sp}. Profit = ₹${sp} − ₹${cp} = ₹${profit}`,
    };
  },

  // Weighted Average / Innings Boost
  () => {
    const n = pick([5, 7, 9, 11]);
    const avg = randInt(32, 54);
    const bump = randInt(4, 9);
    const nextScore = avg + bump * (n + 1);
    return {
      category: "BATTING AVERAGE",
      prompt: `Avg of ${n} inn is ${avg}. Next inn scores ${nextScore}. New avg?`,
      answer: avg + bump,
      hint: `Surplus = ${nextScore} − ${avg} = ${nextScore - avg}. Spread across ${n + 1} inn → +${bump} → ${avg + bump}`,
    };
  },
];

window.generateQuestion = function (tier) {
  const pool =
    tier === 1 ? tier1Generators : tier === 2 ? tier2Generators : tier3Generators;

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
    const first = recentPrompts.values().next().value;
    recentPrompts.delete(first);
  }
  lastCategory = q.category;
  return q;
};
