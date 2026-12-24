// 60fps Canvas Cricket Trajectory, Particle, Shockwave & Kinetic Impact Engine
(function () {
  const canvas = document.getElementById("fx-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let particles = [];
  let rings = [];
  let streaks = [];
  let balls = [];
  let stumps = [];
  let rafId = null;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resize);
  resize();

  function ensureLoop() {
    if (!rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick() {
    ctx.clearRect(0, 0, w, h);

    // Shockwave rings
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.radius += (r.maxRadius - r.radius) * 0.085;
      r.alpha *= 0.945;
      r.lineWidth *= 0.97;

      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = Math.max(0.6, r.lineWidth);
      ctx.stroke();
      ctx.restore();

      if (r.alpha < 0.02) rings.splice(i, 1);
    }

    // Speed streaks
    for (let i = streaks.length - 1; i >= 0; i--) {
      const s = streaks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.alpha *= 0.945;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 3.8, s.y - s.vy * 3.8);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();

      if (s.alpha < 0.025) streaks.splice(i, 1);
    }

    // Smooth Cricket Ball Trajectories + Glowing Motion Trails
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > b.maxTrail) b.trail.shift();

      b.vx *= b.drag;
      b.vy += b.gravity;
      b.x += b.vx;
      b.y += b.vy;
      b.alpha -= b.decay;

      // Draw smooth tapered trail
      if (b.trail.length > 1) {
        for (let t = 1; t < b.trail.length; t++) {
          const p0 = b.trail[t - 1];
          const p1 = b.trail[t];
          const frac = t / b.trail.length;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = b.trailColor;
          ctx.globalAlpha = Math.max(0, b.alpha * frac * 0.7);
          ctx.lineWidth = b.radius * 1.45 * frac;
          ctx.lineCap = "round";
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw leather ball
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      ctx.fillStyle = "#e63946";
      ctx.shadowColor = b.trailColor;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // White seam highlight
      ctx.strokeStyle = "#fdf8ef";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * 0.65, -0.5, 1.3);
      ctx.stroke();
      ctx.restore();

      if (b.alpha <= 0.02 || b.x < -80 || b.x > w + 80 || b.y > h + 80) {
        balls.splice(i, 1);
      }
    }

    // Tumbling Stumps & Bails on Wicket
    for (let i = stumps.length - 1; i >= 0; i--) {
      const st = stumps[i];
      st.vx *= 0.985;
      st.vy += 0.22;
      st.x += st.vx;
      st.y += st.vy;
      st.angle += st.spin;
      st.alpha -= 0.011;

      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.angle);
      ctx.globalAlpha = Math.max(0, st.alpha);
      ctx.strokeStyle = st.color;
      ctx.shadowColor = st.color;
      ctx.shadowBlur = 10;
      ctx.lineWidth = st.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -st.len / 2);
      ctx.lineTo(0, st.len / 2);
      ctx.stroke();
      ctx.restore();

      if (st.alpha <= 0.02) stumps.splice(i, 1);
    }

    // Physics particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      p.size *= 0.992;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p.alpha <= 0.02) particles.splice(i, 1);
    }

    if (particles.length || rings.length || streaks.length || balls.length || stumps.length) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function emitParticles(x, y, colors, count, speedMin, speedMax, gravity = 0.14) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        size: 2.5 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.008 + Math.random() * 0.009,
        drag: 0.975,
        gravity,
        glow: 12,
      });
    }
    ensureLoop();
  }

  function emitRing(x, y, color, maxRadius, lineWidth = 6) {
    rings.push({ x, y, radius: 14, maxRadius, color, alpha: 0.9, lineWidth });
    ensureLoop();
  }

  function emitStreaks(color, count = 16) {
    const cx = w * 0.5;
    const cy = h * 0.45;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 40 + Math.random() * 110;
      const speed = 8 + Math.random() * 10;
      streaks.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        width: 1.5 + Math.random() * 2.2,
        color,
        alpha: 0.85,
      });
    }
    ensureLoop();
  }

  function launchBall(opts) {
    balls.push({
      x: opts.x,
      y: opts.y,
      vx: opts.vx,
      vy: opts.vy,
      gravity: opts.gravity ?? 0.16,
      drag: opts.drag ?? 0.994,
      radius: opts.radius ?? 9,
      trailColor: opts.trailColor ?? "#ffd166",
      maxTrail: opts.maxTrail ?? 16,
      alpha: 1,
      decay: opts.decay ?? 0.008,
      trail: [],
    });
    ensureLoop();
  }

  function scatterStumps(cx, cy) {
    const offsets = [-12, 0, 12];
    offsets.forEach((ox, idx) => {
      stumps.push({
        x: cx + ox,
        y: cy,
        vx: (idx - 1) * 3.8 + (Math.random() - 0.5) * 2,
        vy: -5.5 - Math.random() * 3,
        angle: 0,
        spin: (idx - 1) * 0.09 + (Math.random() - 0.5) * 0.06,
        len: 46,
        width: 4.5,
        color: "#ffd166",
        alpha: 1,
      });
    });
    // Two bails
    [-6, 6].forEach((ox) => {
      stumps.push({
        x: cx + ox,
        y: cy - 24,
        vx: ox * 0.7,
        vy: -8 - Math.random() * 2.5,
        angle: 0.4,
        spin: (Math.random() - 0.5) * 0.25,
        len: 14,
        width: 3.5,
        color: "#ff9f1c",
        alpha: 1,
      });
    });
    ensureLoop();
  }

  function screenImpact(type) {
    const shell = document.querySelector(".app-shell");
    if (!shell) return;
    shell.classList.remove("fx-shake-hard", "fx-shake-soft", "fx-punch");
    void shell.offsetWidth;
    shell.classList.add(type);
    setTimeout(() => shell.classList.remove(type), 550);
  }

  function showCinematic(text, subtext, variant) {
    const overlay = document.getElementById("cinematic-overlay");
    const mainEl = document.getElementById("cinematic-text");
    const subEl = document.getElementById("cinematic-sub");
    if (!overlay || !mainEl || !subEl) return;

    mainEl.textContent = text;
    subEl.textContent = subtext || "";
    overlay.className = `cinematic-overlay active ${variant}`;

    clearTimeout(overlay._hideTimer);
    overlay._hideTimer = setTimeout(() => {
      overlay.className = "cinematic-overlay hidden";
    }, 1750);
  }

  window.gplFX = {
    burstSix() {
      const cx = w * 0.5;
      const cy = h * 0.45;
      emitRing(cx, cy, "#4f46e5", Math.min(w, h) * 0.48, 7);
      emitRing(cx, cy, "#2563eb", Math.min(w, h) * 0.32, 4);
      emitParticles(cx, cy, ["#4f46e5", "#2563eb", "#0d9488", "#0284c7"], 65, 3.5, 11, 0.14);
      emitStreaks("#4f46e5", 18);
      // Soaring parabolic sixer trajectory
      launchBall({
        x: w * 0.15,
        y: h * 0.72,
        vx: w * 0.011,
        vy: -h * 0.017,
        gravity: h * 0.00028,
        radius: 10,
        trailColor: "#4f46e5",
        maxTrail: 20,
        decay: 0.006,
      });
      screenImpact("fx-punch");
      showCinematic("MAXIMUM +6", "OUT OF THE STADIUM", "six");
    },

    burstFour() {
      const cx = w * 0.5;
      const cy = h * 0.48;
      emitRing(cx, cy, "#0284c7", Math.min(w, h) * 0.36, 5);
      emitParticles(cx, cy, ["#0284c7", "#2563eb", "#0d9488"], 40, 3, 9, 0.12);
      emitStreaks("#0284c7", 12);
      // Fast turf-skimming boundary drive
      launchBall({
        x: w * 0.12,
        y: h * 0.76,
        vx: w * 0.014,
        vy: -h * 0.003,
        gravity: h * 0.00012,
        radius: 9,
        trailColor: "#0284c7",
        maxTrail: 18,
        decay: 0.007,
      });
      screenImpact("fx-shake-soft");
      showCinematic("BOUNDARY +4", "PIERCED THE GAP", "four");
    },

    burstRun(runs) {
      const cx = w * 0.5;
      const cy = h * 0.48;
      emitRing(cx, cy, "#2ec476", Math.min(w, h) * 0.24, 4);
      emitParticles(cx, cy, ["#2ec476", "#fdf8ef"], 20, 2.5, 6.5, 0.1);
      // Smooth infield lob
      launchBall({
        x: w * 0.25,
        y: h * 0.68,
        vx: w * 0.0075,
        vy: -h * 0.0085,
        gravity: h * 0.00022,
        radius: 8,
        trailColor: "#2ec476",
        maxTrail: 14,
        decay: 0.009,
      });
      showCinematic(
        runs > 0 ? `+${runs} RUN${runs > 1 ? "S" : ""}` : "FREE HIT SAFE!",
        runs > 0 ? "CLEAN STRIKE" : "DOT BALL",
        "run"
      );
    },

    burstWicket(timedOut) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      emitRing(cx, cy, "#e63946", Math.min(w, h) * 0.38, 6);
      emitParticles(cx, cy, ["#e63946", "#ff9f1c", "#fdf8ef"], 42, 3, 10, 0.16);
      scatterStumps(cx, cy);
      screenImpact("fx-shake-hard");
      showCinematic(timedOut ? "RUN OUT!" : "CLEAN BOWLED!", "STUMPS SHATTERED", "out");
    },

    setUrgent(isUrgent) {
      document.body.classList.toggle("time-urgent", Boolean(isUrgent));
    },
  };
})();

// Classy Slow Ambient Cricket Bat/Ball + Math Symbols Background (Homepage)
(function () {
  const ambCanvas = document.getElementById("ambient-canvas");
  if (!ambCanvas) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = ambCanvas.getContext("2d");
  const SYMBOLS = ["×", "÷", "√", "∛", "π", "∑", "%", "∞", "²", "+", "−"];

  let w = 0;
  let h = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let glyphs = [];
  let motifs = [];
  let arcs = [];
  let t = 0;

  function initEntities() {
    glyphs = Array.from({ length: 26 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.14 - Math.random() * 0.2,
      size: 18 + Math.random() * 22,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.0025,
      alpha: 0.14 + Math.random() * 0.12,
      char: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
      accent: Math.random() < 0.45,
    }));

    motifs = Array.from({ length: 4 }, (_, i) => ({
      x: ((i + 0.5) / 4) * w + (Math.random() - 0.5) * 90,
      y: (0.22 + (i % 2) * 0.52) * h,
      scale: 0.75 + Math.random() * 0.35,
      angle: -0.45 + (Math.random() - 0.5) * 0.4,
      phase: Math.random() * Math.PI * 2,
      speed: 0.005 + Math.random() * 0.004,
      sym: SYMBOLS[(i * 3) % SYMBOLS.length],
    }));

    arcs = [
      { x0: -40, y0: h * 0.78, cx: w * 0.45, cy: h * 0.18, x1: w + 40, y1: h * 0.52, p: 0.15, sp: 0.00055 },
      { x0: w + 40, y0: h * 0.85, cx: w * 0.52, cy: h * 0.28, x1: -40, y1: h * 0.42, p: 0.65, sp: 0.00042 },
    ];
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    ambCanvas.width = Math.floor(w * dpr);
    ambCanvas.height = Math.floor(h * dpr);
    ambCanvas.style.width = `${w}px`;
    ambCanvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initEntities();
  }

  window.addEventListener("resize", resize);
  resize();

  function quadPoint(p, x0, y0, cx, cy, x1, y1) {
    const u = 1 - p;
    return {
      x: u * u * x0 + 2 * u * p * cx + p * p * x1,
      y: u * u * y0 + 2 * u * p * cy + p * p * y1,
    };
  }

  function drawBatBallMotif(m) {
    const floatY = Math.sin(t * m.speed + m.phase) * 10;
    const tilt = Math.sin(t * m.speed * 0.7 + m.phase) * 0.06;

    ctx.save();
    ctx.translate(m.x, m.y + floatY);
    ctx.rotate(m.angle + tilt);
    ctx.scale(m.scale, m.scale);

    // Subtle geometric cricket bat (line art)
    ctx.strokeStyle = "rgba(15, 23, 42, 0.2)";
    ctx.fillStyle = "rgba(79, 70, 229, 0.05)";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    // Handle
    ctx.beginPath();
    ctx.roundRect(-3.5, -46, 7, 22, 3);
    ctx.stroke();
    // Blade
    ctx.beginPath();
    ctx.roundRect(-11, -24, 22, 58, 5);
    ctx.fill();
    ctx.stroke();
    // Center ridge
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 30);
    ctx.stroke();

    // Fused stitched cricket ball orbiting gently beside the sweet spot
    const bx = 26 + Math.cos(t * 0.008 + m.phase) * 5;
    const by = 4 + Math.sin(t * 0.008 + m.phase) * 5;
    ctx.strokeStyle = "rgba(220, 38, 38, 0.34)";
    ctx.fillStyle = "rgba(220, 38, 38, 0.12)";
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Seam curve
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.arc(bx, by, 9, -0.8, 1.4);
    ctx.stroke();
    ctx.setLineDash([]);

    // Math symbol inside/beside the ball
    ctx.fillStyle = "rgba(79, 70, 229, 0.42)";
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(m.sym, bx, by);

    ctx.restore();
  }

  function loop() {
    const startScreen = document.getElementById("start-screen");
    const onHome = startScreen && !startScreen.classList.contains("hidden");
    ambCanvas.style.opacity = onHome ? "1" : "0";

    if (onHome) {
      t += 1;
      ctx.clearRect(0, 0, w, h);

      // 1. Slow dotted trajectory arcs with gliding cricket ball
      arcs.forEach((a) => {
        ctx.save();
        ctx.strokeStyle = "rgba(79, 70, 229, 0.18)";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(a.x0, a.y0);
        ctx.quadraticCurveTo(a.cx, a.cy, a.x1, a.y1);
        ctx.stroke();
        ctx.restore();

        a.p = (a.p + a.sp) % 1;
        const pt = quadPoint(a.p, a.x0, a.y0, a.cx, a.cy, a.x1, a.y1);
        ctx.save();
        ctx.fillStyle = "rgba(220, 38, 38, 0.42)";
        ctx.strokeStyle = "rgba(220, 38, 38, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // 2. Classy bat + ball + math symbol motifs
      motifs.forEach(drawBatBallMotif);

      // 3. Gently floating math glyphs
      glyphs.forEach((g) => {
        g.x += g.vx + Math.sin(t * 0.008 + g.y * 0.01) * 0.08;
        g.y += g.vy;
        g.rot += g.vRot;

        if (g.y < -30) {
          g.y = h + 30;
          g.x = Math.random() * w;
        }
        if (g.x < -30) g.x = w + 30;
        if (g.x > w + 30) g.x = -30;

        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.rot);
        ctx.fillStyle = g.accent
          ? `rgba(79, 70, 229, ${g.alpha * 1.2})`
          : `rgba(15, 23, 42, ${g.alpha})`;
        ctx.font = `700 ${Math.round(g.size)}px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(g.char, 0, 0);
        ctx.restore();
      });
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();

// Tactile Haptics (Mobile Vibration + Interactive 3D Card Sheen)
(function () {
  window.haptic = function (type = "tap") {
    if (!navigator.vibrate) return;
    if (type === "tap") navigator.vibrate(10);
    else if (type === "win") navigator.vibrate([16, 28, 22]);
    else if (type === "out") navigator.vibrate([38, 25, 38]);
  };

  const canHover = window.matchMedia && window.matchMedia("(hover: hover)").matches;
  if (!canHover) return;

  document.querySelectorAll(".mode-card, .shot-btn").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rx = ((y / rect.height) - 0.5) * -5;
      const ry = ((x / rect.width) - 0.5) * 6;
      card.style.setProperty("--mx", `${x}px`);
      card.style.setProperty("--my", `${y}px`);
      card.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
})();
