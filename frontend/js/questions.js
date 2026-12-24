// Procedural + Non-Standard Desi Mental Math Question Engine
// All answers are exact integers so typing is fast and unambiguous.

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[randInt(0, arr.length - 1)];

const recentPrompts = new Set();
let lastCategory = "";

// --- TIER 1: 1–2 RUNS (Speed Math, Missing Numbers, Everyday Desi) ---
const tier1Generators = [
  // 2-digit x 11 (varied phrasing)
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

  // Square ending in 5 or missing base
  () => {
    const t = randInt(2, 9);
    const n = t * 10 + 5;
    const sq = n * n;
    const reverse = Math.random() < 0.35;
    return reverse
      ? {
          category: "REVERSE SQUARE",
          prompt: `?² = ${sq} (find positive ?)`,
          answer: n,
          hint: `Ends in 25 → unit digit 5. ${t * (t + 1)} = ${t}×${t + 1} → ${n}`,
        }
      : {
          category: "VEDIC SQUARE",
          prompt: `${n}²`,
          answer: sq,
          hint: `${t} × (${t}+1) = ${t * (t + 1)}, append 25 → ${sq}`,
        };
  },

  // Multiply by 25 or 50
  () => {
    const k = randInt(4, 24);
    const n = k * 4;
    const ans = n * 25;
    const prompt = pick([
      `${n} × 25`,
      `25 overs × ${n} runs/over? (hypothetical!) = ?`,
      `? ÷ 25 = ${n}`,
    ]);
    return {
      category: "SPEED ×25",
      prompt,
      answer: ans,
      hint: `Divide by 4 & ×100: (${n} ÷ 4) × 100 = ${k * 100}`,
    };
  },

  // Chai & Samosa / Auto Fare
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

  // Missing factor equation
  () => {
    const a = pick([12, 14, 15, 16, 18, 24, 25]);
    const b = randInt(4, 15);
    const prod = a * b;
    return {
      category: "MISSING FACTOR",
      prompt: `${a} × ? = ${prod}`,
      answer: b,
      hint: `${prod} ÷ ${a} = ${b}`,
    };
  },

  // Quick % of Rupees or reverse %
  () => {
    const pct = pick([10, 15, 20, 25, 30, 40]);
    const base = pick([200, 400, 500, 600, 800, 1200, 1600]);
    const ans = (pct * base) / 100;
    const reverse = Math.random() < 0.35;
    return reverse
      ? {
          category: "UPI CASHBACK",
          prompt: `${pct}% cashback on ₹? gives ₹${ans}`,
          answer: base,
          hint: `${pct}% = ₹${ans} → 100% = ₹${ans} × ${100 / pct} = ₹${base}`,
        }
      : {
          category: "DESI PERCENT",
          prompt: `${pct}% of ₹${base}`,
          answer: ans,
          hint: `10% is ₹${base / 10}. Scale from there → ₹${ans}`,
        };
  },

  // Number Pattern (AP / Difference)
  () => {
    const start = randInt(7, 29);
    const step = randInt(6, 17);
    const seq = [start, start + step, start + 2 * step, start + 3 * step];
    const ans = start + 4 * step;
    return {
      category: "PATTERN PULSE",
      prompt: `Next in series: ${seq.join(", ")}, ?`,
      answer: ans,
      hint: `Constant jump of +${step} → ${seq[3]} + ${step} = ${ans}`,
    };
  },
];

// --- TIER 2: 4 RUNS (Vedic Sutras, Chains, Real-World Ratios) ---
const tier2Generators = [
  // Vedic Nikhilam (Below 100)
  () => {
    const d1 = randInt(2, 11);
    let d2 = randInt(2, 11);
    if (d1 === d2) d2 = d1 + 1;
    const a = 100 - d1;
    const b = 100 - d2;
    const left = a - d2;
    const right = d1 * d2;
    return {
      category: "VEDIC NIKHILAM",
      prompt: `${a} × ${b}`,
      answer: a * b,
      hint: `Deficits -${d1}, -${d2}. Left: ${a}-${d2}=${left}. Right: ${d1}×${d2}=${String(right).padStart(2, "0")} → ${a * b}`,
    };
  },

  // Difference of squares (m - d)(m + d) or consecutive squares
  () => {
    if (Math.random() < 0.45) {
      const n = randInt(14, 48);
      const ans = 2 * n + 1;
      return {
        category: "SQUARE GAP",
        prompt: `${n + 1}² − ${n}² = ?`,
        answer: ans,
        hint: `a² − b² = (a+b)(a−b) = ${n + 1} + ${n} = ${ans}`,
      };
    }
    const m = pick([30, 40, 50, 60, 70, 80, 90]);
    const d = randInt(2, 6);
    const a = m - d;
    const b = m + d;
    return {
      category: "(a−b)(a+b) TRICK",
      prompt: `${a} × ${b}`,
      answer: a * b,
      hint: `Both are ${d} away from ${m}: ${m}² - ${d}² = ${m * m} - ${d * d} = ${a * b}`,
    };
  },

  // 18% GST or 12% GST on ₹
  () => {
    const rate = pick([12, 18]);
    const price = pick([500, 1000, 1500, 2000, 2500, 3000, 4000]);
    const gst = (price * rate) / 100;
    const total = price + gst;
    return {
      category: `${rate}% GST BILL`,
      prompt: `Bill ₹${price} + ${rate}% GST = ₹?`,
      answer: total,
      hint: `${rate}% of ${price} = ₹${gst} → ₹${price} + ₹${gst} = ₹${total}`,
    };
  },

  // Lakhs & Crores
  () => {
    const divisor = pick([4, 5, 6, 8, 10, 12, 15, 20, 25]);
    const ans = randInt(4, 18);
    const totalLakhs = divisor * ans;
    const crores = (totalLakhs / 100).toFixed(2).replace(/\.?0+$/, "");
    return {
      category: "CRORE TO LAKH",
      prompt: `₹${crores} Crore ÷ ${divisor} = ? Lakhs`,
      answer: ans,
      hint: `₹${crores} Cr = ${totalLakhs} Lakhs. ${totalLakhs} ÷ ${divisor} = ${ans} Lakhs`,
    };
  },

  // Multiply by 99 or 98
  () => {
    const mult = pick([98, 99]);
    const n = randInt(18, 87);
    const diff = 100 - mult;
    return {
      category: `VEDIC ×${mult}`,
      prompt: `${n} × ${mult}`,
      answer: n * mult,
      hint: `${n} × 100 - ${diff === 1 ? n : `${diff}×${n}`} = ${n * 100} - ${n * diff} = ${n * mult}`,
    };
  },

  // Dual-percentage chain
  () => {
    const p1 = pick([10, 20, 25]);
    const b1 = pick([200, 400, 600, 800]);
    const p2 = pick([15, 30, 50]);
    const b2 = pick([100, 200, 400]);
    const ans = (p1 * b1) / 100 + (p2 * b2) / 100;
    return {
      category: "DUAL % CHAIN",
      prompt: `${p1}% of ${b1} + ${p2}% of ${b2} = ?`,
      answer: ans,
      hint: `${(p1 * b1) / 100} + ${(p2 * b2) / 100} = ${ans}`,
    };
  },

  // Cricket Chase / Average
  () => {
    const overs = pick([4, 5, 6, 8, 12]);
    const rrr = randInt(7, 15);
    const target = overs * rrr;
    const prompt = pick([
      `Need ${target} runs in ${overs} overs. Req. Run Rate?`,
      `Scored ${target} runs in ${overs} overs. Run Rate?`,
    ]);
    return {
      category: "CRICKET CHASE",
      prompt,
      answer: rrr,
      hint: `${target} ÷ ${overs} overs = ${rrr} runs/over`,
    };
  },
];

// --- TIER 3: 6 RUNS (High-Skill Mental Math & Puzzles) ---
const tier3Generators = [
  // Vedic Above 100
  () => {
    const d1 = randInt(3, 14);
    const d2 = randInt(3, 14);
    const a = 100 + d1;
    const b = 100 + d2;
    const ans = a * b;
    const prod = d1 * d2;
    return {
      category: "VEDIC ABOVE-100",
      prompt: `${a} × ${b}`,
      answer: ans,
      hint: `Surplus +${d1}, +${d2}. ${a}+${d2}=${a + d2} (carry if ${prod}≥100), ${d1}×${d2}=${prod} → ${ans}`,
    };
  },

  // Antyayordasake (Same tens, units sum to 10)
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
      hint: `Same tens (${t}), units sum to 10: ${t}×${t + 1}=${t * (t + 1)}, ${u1}×${u2}=${String(u1 * u2).padStart(2, "0")} → ${a * b}`,
    };
  },

  // 3-digit x 11
  () => {
    const a = randInt(1, 7);
    const b = randInt(1, 8);
    const c = randInt(1, 9);
    const n = a * 100 + b * 10 + c;
    return {
      category: "3-DIGIT ×11",
      prompt: `${n} × 11`,
      answer: n * 11,
      hint: `${n}0 + ${n} = ${n * 10} + ${n} = ${n * 11}`,
    };
  },

  // Shakuntala Devi Cube Root
  () => {
    const roots = [12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 32, 33, 34, 35, 36, 37, 38, 39, 41, 42, 43, 44, 45];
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

  // 4-Digit Exact Square Root
  () => {
    const k = pick([32, 34, 36, 38, 42, 44, 46, 48, 52, 54, 56, 58, 62, 64, 66, 68, 72, 74, 76, 78, 82, 84, 86, 88]);
    const sq = k * k;
    return {
      category: "FAST √ROOT",
      prompt: `√${sq.toLocaleString("en-IN")}`,
      answer: k,
      hint: `Between ${Math.floor(k / 10) * 10}² (${(Math.floor(k / 10) * 10) ** 2}) & ${(Math.floor(k / 10) + 1) * 10}², ends in ${sq % 10} → ${k}`,
    };
  },

  // Vande Bharat Train Speed (km/h -> meters in t seconds)
  () => {
    const mps = pick([20, 25, 30, 35, 40]);
    const kmh = (mps * 18) / 5;
    const sec = randInt(6, 15);
    const dist = mps * sec;
    return {
      category: "VANDE BHARAT",
      prompt: `Train at ${kmh} km/h. Meters covered in ${sec}s?`,
      answer: dist,
      hint: `${kmh} × 5/18 = ${mps} m/s. ${mps} × ${sec}s = ${dist} m`,
    };
  },

  // Double Discount (20% off, then 10% off)
  () => {
    const mrp = pick([500, 1000, 1500, 2000, 2500, 3000, 5000]);
    const finalPrice = mrp * 0.72;
    return {
      category: "SALE: 20% + 10% OFF",
      prompt: `MRP ₹${mrp}: 20% off, then extra 10% off = ₹?`,
      answer: finalPrice,
      hint: `After 20% off: ₹${mrp * 0.8}. Minus 10% (₹${mrp * 0.08}) → ₹${finalPrice}`,
    };
  },

  // Algebraic / Age / Ratio Puzzle
  () => {
    const x = randInt(6, 19);
    const mult = randInt(2, 4);
    const add = randInt(4, 15);
    const rhs = mult * x + add;
    return {
      category: "MENTAL ALGEBRA",
      prompt: `${mult}x + ${add} = ${rhs}. Find x`,
      answer: x,
      hint: `${rhs} − ${add} = ${rhs - add}. Divide by ${mult} → ${x}`,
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
