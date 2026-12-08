// Procedural Indian-centric Mental Math Question Generator
// All answers are exact integers so typing is fast and unambiguous.

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[randInt(0, arr.length - 1)];

// --- TIER 1: 1–2 RUNS (Warm-up Vedic & Desi Speed Math) ---
const tier1Generators = [
  // 2-digit x 11
  () => {
    const a = randInt(2, 9);
    const b = randInt(1, 9);
    const n = a * 10 + b;
    const sum = a + b;
    const hint =
      sum < 10
        ? `Put ${a}+${b}=${sum} between ${a} and ${b} → ${n * 11}`
        : `${a}+${b}=${sum} (carry 1 to ${a}) → ${n * 11}`;
    return {
      category: "VEDIC ×11",
      prompt: `${n} × 11`,
      answer: n * 11,
      hint,
    };
  },

  // Square ending in 5
  () => {
    const t = randInt(2, 9);
    const n = t * 10 + 5;
    return {
      category: "VEDIC SQUARE",
      prompt: `${n}²`,
      answer: n * n,
      hint: `${t} × (${t}+1) = ${t * (t + 1)}, append 25 → ${n * n}`,
    };
  },

  // Multiply by 25
  () => {
    const k = randInt(4, 24);
    const n = k * 4;
    return {
      category: "SPEED ×25",
      prompt: `${n} × 25`,
      answer: n * 25,
      hint: `Divide by 4 and ×100: (${n} ÷ 4) × 100 = ${k} × 100 = ${n * 25}`,
    };
  },

  // Chai & Samosa Tapri Bill
  () => {
    const chai = randInt(3, 8);
    const samosa = randInt(2, 6);
    const total = chai * 12 + samosa * 15;
    return {
      category: "CHAI TAPRI BILL",
      prompt: `${chai} Chai (₹12) + ${samosa} Samosas (₹15) = ₹?`,
      answer: total,
      hint: `${chai}×12 (${chai * 12}) + ${samosa}×15 (${samosa * 15}) = ₹${total}`,
    };
  },

  // Quick % of Rupees
  () => {
    const pct = pick([15, 20, 25, 30]);
    const base = pick([200, 400, 600, 800, 1200, 1600]);
    const ans = (pct * base) / 100;
    return {
      category: "DESI PERCENT",
      prompt: `${pct}% of ₹${base}`,
      answer: ans,
      hint: `10% is ₹${base / 10}. Scale from there → ₹${ans}`,
    };
  },
];

// --- TIER 2: 4 RUNS (Decent Mental Math) ---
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

  // Difference of squares (m - d)(m + d)
  () => {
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

  // 18% GST on ₹
  () => {
    const price = pick([500, 1000, 1500, 2000, 2500, 3000, 4000]);
    const gst = (price * 18) / 100;
    const total = price + gst;
    return {
      category: "18% GST BILL",
      prompt: `₹${price} + 18% GST = ₹?`,
      answer: total,
      hint: `10% (${price * 0.1}) + 8% (${price * 0.08}) = ₹${gst} GST → ₹${total}`,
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

  // Multiply by 99
  () => {
    const n = randInt(18, 87);
    return {
      category: "VEDIC ×99",
      prompt: `${n} × 99`,
      answer: n * 99,
      hint: `${n} × 100 - ${n} = ${n * 100} - ${n} = ${n * 99}`,
    };
  },

  // Cricket Required Run Rate / Runs
  () => {
    const overs = pick([4, 5, 6, 8, 12]);
    const rrr = randInt(7, 14);
    const target = overs * rrr;
    return {
      category: "CRICKET CHASE",
      prompt: `Need ${target} runs in ${overs} overs. Req. Run Rate?`,
      answer: rrr,
      hint: `${target} ÷ ${overs} overs = ${rrr} runs/over`,
    };
  },
];

// --- TIER 3: 6 RUNS (High-Skill Mental Math) ---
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
];

window.generateQuestion = function (tier) {
  const pool = tier === 1 ? tier1Generators : tier === 2 ? tier2Generators : tier3Generators;
  return pick(pool)();
};
