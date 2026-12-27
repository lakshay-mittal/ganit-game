const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadQuestionsEngine() {
  const code = fs.readFileSync(
    path.join(__dirname, "..", "frontend", "js", "questions.js"),
    "utf8"
  );
  const sandbox = {
    window: {},
    Math,
    Number,
    String,
    Array,
    Object,
  };
  sandbox.window = sandbox;
  vm.runInNewContext(code, sandbox);
  return sandbox;
}

describe("Questions Engine & Vedic Hints", () => {
  it("generates valid, NaN-free integer questions across all tiers and skill levels", () => {
    const eng = loadQuestionsEngine();
    for (let lvl = 1; lvl <= 3; lvl++) {
      for (const tier of [1, 2, 3]) {
        for (let i = 0; i < 150; i++) {
          const q = eng.generateQuestion(tier);
          assert.equal(typeof q.category, "string");
          assert.ok(q.category.length > 0);
          assert.equal(typeof q.prompt, "string");
          assert.ok(q.prompt.length > 0);
          assert.ok(!/NaN|undefined|null|\[object/i.test(q.prompt), `Corrupt prompt: ${q.prompt}`);
          assert.ok(Number.isInteger(q.answer) && Number.isFinite(q.answer) && q.answer >= 0, `Invalid whole-number answer for "${q.prompt}": ${q.answer}`);
          assert.equal(typeof q.hint, "string");
          assert.ok(q.hint.length > 5);
          assert.ok(!/NaN|undefined|\[object/i.test(q.hint), `Corrupt hint: ${q.hint}`);
          assert.ok(!/(\d+)\s*\+\s*(\d+)\s*=\s*\1\s*\+\s*\2/.test(q.hint), `Redundant hint: ${q.hint}`);
        }
      }
      // Advance skill level for next iteration
      for (let s = 0; s < 5; s++) eng.updateSkillOnBall(true, s + 1);
    }
  });

  it("verifies mathematical accuracy and 3-step hints for FAST √ROOT and SHAKUNTALA DEVI ∛", () => {
    const eng = loadQuestionsEngine();
    for (let i = 0; i < 6; i++) eng.updateSkillOnBall(true, i + 1);

    let sqrtCount = 0;
    let cbrtCount = 0;
    for (let i = 0; i < 500; i++) {
      const q = eng.generateQuestion(3);
      if (q.category === "FAST √ROOT") {
        sqrtCount++;
        const numInPrompt = Number(q.prompt.replace(/[^\d]/g, ""));
        assert.equal(q.answer * q.answer, numInPrompt, `Mismatch: ${q.answer}² != ${numInPrompt}`);
        assert.match(q.hint, /unit digit is \d or \d/);
        assert.match(q.hint, /Midpoint \d+² = \d+/);
      } else if (q.category === "SHAKUNTALA DEVI ∛") {
        cbrtCount++;
        const numInPrompt = Number(q.prompt.replace(/[^\d]/g, ""));
        assert.equal(q.answer ** 3, numInPrompt, `Mismatch: ${q.answer}³ != ${numInPrompt}`);
        assert.match(q.hint, /unit digit is \d/);
      }
    }
    assert.ok(sqrtCount > 0, "Expected FAST √ROOT questions");
    assert.ok(cbrtCount > 0, "Expected SHAKUNTALA DEVI ∛ questions");
  });

  it("handles extreme streak swings, boundary levels, and unexpected tier inputs", () => {
    const eng = loadQuestionsEngine();
    assert.equal(eng.getPlayerLevel(), 1);

    // Repeated misses must never drop below level 1
    for (let i = 0; i < 20; i++) eng.updateSkillOnBall(false, 0);
    assert.equal(eng.getPlayerLevel(), 1);

    // Massive winning streak must cap cleanly without breaking generation
    for (let i = 0; i < 100; i++) eng.updateSkillOnBall(true, i + 1);
    assert.ok(eng.getPlayerLevel() <= 3 && eng.getPlayerLevel() >= 1);

    // Unexpected tier values should still safely fall back
    for (const weirdTier of [0, -1, 99, null, undefined, "3"]) {
      const q = eng.generateQuestion(weirdTier);
      assert.ok(Number.isInteger(q.answer));
    }
  });

  it("generates same-category questions when refreshing a specific trick concept", () => {
    const eng = loadQuestionsEngine();
    for (const [tier, cat] of [
      [1, "VEDIC ×11"],
      [2, "18% GST BILL"],
      [3, "FAST √ROOT"],
      [3, "VEDIC CROSSWISE"],
    ]) {
      for (let i = 0; i < 10; i++) {
        const q = eng.generateQuestionForCategory(tier, cat);
        assert.equal(q.category, cat);
        assert.ok(Number.isInteger(q.answer));
      }
    }
  });
});
