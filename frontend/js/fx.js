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
  let batsmen = [];
  let fielders = [];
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

      // Draw leather ball (Electric Blue / Mint hue family)
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      ctx.fillStyle = "#60a5fa";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp seam highlight
      ctx.strokeStyle = "#f3f6fb";
      ctx.lineWidth = 1.5;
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
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p.alpha <= 0.02) particles.splice(i, 1);
    }

    // Articulated Stick Batsman Shot Animations
    for (let i = batsmen.length - 1; i >= 0; i--) {
      const bm = batsmen[i];
      bm.t += 1 / 78; // ~1.3s smooth playback at 60fps
      if (bm.t >= 1) {
        batsmen.splice(i, 1);
        continue;
      }
      drawBatsman(bm);
    }

    // Stick Fielder Catch Animations
    for (let i = fielders.length - 1; i >= 0; i--) {
      const f = fielders[i];
      f.t += 1 / 82; // ~1.35s smooth playback
      if (f.t >= 1) {
        fielders.splice(i, 1);
        continue;
      }
      drawFielder(f);
    }

    if (particles.length || rings.length || streaks.length || balls.length || stumps.length || batsmen.length || fielders.length) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function spawnBatsman(style) {
    batsmen.length = 0;
    batsmen.push({
      style,
      t: 0,
      x: Math.min(w * 0.24, 240),
      y: h * 0.78,
      scale: Math.min(1.15, Math.max(0.75, w / 900)),
    });
    ensureLoop();
  }

  function drawBatsman(bm) {
    const p = bm.t;
    const swing = easeOutCubic(Math.min(1, p * 2.1));
    const fade = p > 0.75 ? 1 - (p - 0.75) / 0.25 : Math.min(1, p * 8);

    // Shot-specific kinematics: torso lean, crouch, and bat angle (radians)
    let batStart = -0.35;
    let batEnd = 0.45;
    let leanX = 6;
    let crouchY = 0;
    let frontStride = 14;
    let batColor = "#2f6bff";

    if (bm.style === "nudge") {
      batStart = -0.25;
      batEnd = 0.35;
      leanX = 8;
      frontStride = 12;
      batColor = "#2f6bff";
    } else if (bm.style === "straight") {
      batStart = -0.85;
      batEnd = 1.15;
      leanX = 16;
      frontStride = 22;
      batColor = "#60a5fa";
    } else if (bm.style === "cover") {
      batStart = -1.1;
      batEnd = 1.4;
      leanX = 20;
      crouchY = 4;
      frontStride = 26;
      batColor = "#60a5fa";
    } else if (bm.style === "on") {
      batStart = -0.7;
      batEnd = 1.55;
      leanX = 14;
      frontStride = 20;
      batColor = "#60a5fa";
    } else if (bm.style === "pull") {
      batStart = -1.9;
      batEnd = 0.75;
      leanX = -10;
      crouchY = 5;
      frontStride = 10;
      batColor = "#2f6bff";
    } else if (bm.style === "scoop") {
      batStart = 0.5;
      batEnd = -2.1; // sweeps up and behind head!
      leanX = -12;
      crouchY = 14;
      frontStride = 16;
      batColor = "#2f6bff";
    } else if (bm.style === "slog") {
      batStart = -1.5;
      batEnd = 1.7;
      leanX = 12;
      crouchY = 10;
      frontStride = 24;
      batColor = "#2f6bff";
    } else if (bm.style === "bowled") {
      batStart = -0.9;
      batEnd = 0.25; // late awkward miss
      leanX = -6;
      crouchY = 4;
      frontStride = 8;
      batColor = "#ff4757";
    } else if (bm.style === "caught") {
      batStart = -0.6;
      batEnd = 1.3; // mistimed sky-high edge
      leanX = 4;
      crouchY = 6;
      frontStride = 12;
      batColor = "#ff4757";
    } else if (bm.style === "runout") {
      batStart = -0.3;
      batEnd = 0.9; // desperate forward dive
      leanX = 32;
      crouchY = 18;
      frontStride = 30;
      batColor = "#ff4757";
    }

    const batAngle = batStart + (batEnd - batStart) * swing;
    const bodyLean = leanX * swing;
    const dropY = crouchY * swing;
    const stride = frontStride * swing;

    ctx.save();
    ctx.translate(bm.x, bm.y);
    ctx.scale(bm.scale, bm.scale);
    ctx.globalAlpha = Math.max(0, fade * 0.92);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Crease line under batsman
    ctx.strokeStyle = "rgba(243, 246, 251, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(44, 0);
    ctx.stroke();

    const hipX = bodyLean * 0.4;
    const hipY = -36 + dropY;
    const shoulderX = bodyLean;
    const shoulderY = -70 + dropY;

    // Legs
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(hipX, hipY);
    ctx.lineTo(12 + stride, 0);
    ctx.stroke();

    // Torso
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Helmet / Head
    ctx.fillStyle = "#60a5fa";
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(shoulderX + 3, shoulderY - 13, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hands & Bat
    const handX = shoulderX + 12;
    const handY = shoulderY + 12;
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY + 4);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Willow Bat swinging around hands
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(batAngle);
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();

    ctx.strokeStyle = batColor;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, 46);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function spawnFielder(catchX, catchY) {
    fielders.length = 0;
    fielders.push({
      t: 0,
      catchX,
      catchY,
      startX: Math.min(w - 40, catchX + 52),
      groundY: h * 0.78,
      scale: Math.min(1.12, Math.max(0.75, w / 900)),
      caughtRinged: false,
    });
    ensureLoop();
  }

  function drawFielder(f) {
    const p = f.t;
    const move = easeOutCubic(Math.min(1, p / 0.56));
    const caught = p >= 0.56;
    const fade = p > 0.8 ? 1 - (p - 0.8) / 0.2 : Math.min(1, p * 8);

    const curX = f.startX + (f.catchX - f.startX) * move;
    const jumpArc = p < 0.65 ? Math.sin((p / 0.65) * Math.PI) * 18 : 0;
    const footY = f.groundY - jumpArc;

    if (caught && !f.caughtRinged) {
      f.caughtRinged = true;
      balls.length = 0; // Ball is cleanly held in fielder's hands!
      emitRing(f.catchX, f.catchY, "#ff4757", 48, 4);
    }

    ctx.save();
    ctx.translate(curX, footY);
    ctx.scale(f.scale, f.scale);
    ctx.globalAlpha = Math.max(0, fade * 0.94);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const lean = caught ? 2 : -10 * (1 - move);
    const hipX = lean * 0.4;
    const hipY = -34;
    const shoulderX = lean;
    const shoulderY = -66;

    // Legs (running stride -> planted)
    const stride = caught ? 10 : Math.sin(p * 26) * 14;
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10 - stride * 0.4, 0);
    ctx.lineTo(hipX, hipY);
    ctx.lineTo(10 + stride * 0.4, 0);
    ctx.stroke();

    // Torso
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#ff4757";
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(shoulderX - 2, shoulderY - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Both arms reaching up to catch!
    const handX = caught ? 0 : (f.catchX - curX) * 0.35;
    const handY = shoulderY - (caught ? 24 : 18 * move);
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 4, shoulderY + 4);
    ctx.lineTo(handX - 5, handY);
    ctx.moveTo(shoulderX + 4, shoulderY + 4);
    ctx.lineTo(handX + 5, handY);
    ctx.stroke();

    // Ball held in hands once caught
    if (caught) {
      ctx.fillStyle = "#ff4757";
      ctx.strokeStyle = "#f3f6fb";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(handX, handY - 3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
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
        color: "#f3f6fb",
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
        color: "#ff4757",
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
      const variants = [
        {
          style: "pull",
          label: "MASSIVE PULL SHOT",
          badge: "PULL SHOT SIX! +6",
          commentary: "MASSIVE PULL SHOT! Hooked high into the stands for 6!",
          ball: { x: w * 0.24, y: h * 0.64, vx: w * 0.011, vy: -h * 0.016, gravity: h * 0.00026 },
        },
        {
          style: "scoop",
          label: "AUDACIOUS SCOOP",
          badge: "SCOOP SIX! +6",
          commentary: "AUDACIOUS SCOOP! Ramped cleanly over the keeper for 6!",
          ball: { x: w * 0.24, y: h * 0.66, vx: -w * 0.0045, vy: -h * 0.018, gravity: h * 0.00024 },
        },
        {
          style: "slog",
          label: "HUGE SLOG SWEEP",
          badge: "SLOG SWEEP SIX! +6",
          commentary: "HUGE SLOG SWEEP! Dispatched over long-on for a maximum 6!",
          ball: { x: w * 0.25, y: h * 0.68, vx: w * 0.012, vy: -h * 0.017, gravity: h * 0.00028 },
        },
      ];
      const shot = variants[Math.floor(Math.random() * variants.length)];
      spawnBatsman(shot.style);
      emitRing(cx, cy, "#2f6bff", Math.min(w, h) * 0.48, 7);
      emitRing(cx, cy, "#60a5fa", Math.min(w, h) * 0.32, 4);
      emitParticles(cx, cy, ["#2f6bff", "#60a5fa", "#3b82f6", "#93c5fd"], 56, 3.5, 11, 0.14);
      emitStreaks("#2f6bff", 18);
      launchBall({
        ...shot.ball,
        radius: 10,
        trailColor: "#2f6bff",
        maxTrail: 20,
        decay: 0.0055,
      });
      screenImpact("fx-punch");
      showCinematic("MAXIMUM +6", shot.label, "six");
      return { badge: shot.badge, commentary: shot.commentary };
    },

    burstFour() {
      const cx = w * 0.5;
      const cy = h * 0.48;
      const variants = [
        {
          style: "straight",
          label: "STRAIGHT DRIVE",
          badge: "STRAIGHT DRIVE! +4",
          commentary: "TEXTBOOK STRAIGHT DRIVE! Races past the bowler for 4!",
          ball: { x: w * 0.25, y: h * 0.74, vx: w * 0.015, vy: -h * 0.002, gravity: h * 0.0001 },
        },
        {
          style: "cover",
          label: "CRACKING COVER DRIVE",
          badge: "COVER DRIVE! +4",
          commentary: "CRACKING COVER DRIVE! Pierces the gap at cover for 4!",
          ball: { x: w * 0.25, y: h * 0.75, vx: w * 0.014, vy: -h * 0.0045, gravity: h * 0.00014 },
        },
        {
          style: "on",
          label: "SILKY ON DRIVE",
          badge: "ON DRIVE! +4",
          commentary: "SILKY ON DRIVE! Timed to perfection through mid-on for 4!",
          ball: { x: w * 0.25, y: h * 0.73, vx: w * 0.013, vy: -h * 0.0035, gravity: h * 0.00012 },
        },
      ];
      const shot = variants[Math.floor(Math.random() * variants.length)];
      spawnBatsman(shot.style);
      emitRing(cx, cy, "#60a5fa", Math.min(w, h) * 0.36, 5);
      emitParticles(cx, cy, ["#60a5fa", "#2f6bff", "#93c5fd"], 36, 3, 9, 0.12);
      emitStreaks("#60a5fa", 12);
      launchBall({
        ...shot.ball,
        radius: 9,
        trailColor: "#60a5fa",
        maxTrail: 18,
        decay: 0.0065,
      });
      screenImpact("fx-shake-soft");
      showCinematic("BOUNDARY +4", shot.label, "four");
      return { badge: shot.badge, commentary: shot.commentary };
    },

    burstRun(runs) {
      const cx = w * 0.5;
      const cy = h * 0.48;
      spawnBatsman("nudge");
      emitRing(cx, cy, "#2f6bff", Math.min(w, h) * 0.22, 4);
      emitParticles(cx, cy, ["#2f6bff", "#60a5fa"], 14, 2, 5.5, 0.1);
      // Gentle nudge into the gap
      launchBall({
        x: w * 0.25,
        y: h * 0.72,
        vx: w * 0.0065,
        vy: -h * 0.006,
        gravity: h * 0.00024,
        radius: 8,
        trailColor: "#2f6bff",
        maxTrail: 12,
        decay: 0.01,
      });
      const sub = runs === 2 ? "QUICK TWO — SOFT NUDGE" : runs === 1 ? "WRISTY SINGLE" : "DOT BALL";
      showCinematic(runs > 0 ? `+${runs} RUN${runs > 1 ? "S" : ""}` : "FREE HIT SAFE!", sub, "run");
      return {
        badge: runs > 0 ? `+${runs} RUN${runs > 1 ? "S" : ""}` : "DOT BALL (FREE HIT SAVED YOU!)",
        commentary:
          runs === 2
            ? "Soft nudge into the gap—hurried back for a quick two!"
            : runs === 1
            ? "Wristy nudge into the gap for a sharp single."
            : "Free Hit kept your stumps safe!",
      };
    },

    burstWicket(timedOut) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      emitRing(cx, cy, "#ff4757", Math.min(w, h) * 0.38, 6);
      emitParticles(cx, cy, ["#ff4757", "#ff6b81", "#f3f6fb"], 42, 3, 10, 0.16);
      screenImpact("fx-shake-hard");

      if (timedOut) {
        spawnBatsman("runout");
        scatterStumps(Math.min(w * 0.32, 310), h * 0.74);
        showCinematic("RUN OUT!", "SHORT OF THE CREASE", "out");
        return {
          badge: "RUN OUT! (TIME UP)",
          commentary: "RUN OUT! Short of the crease as the clock ran out!",
        };
      }

      if (Math.random() < 0.5) {
        spawnBatsman("bowled");
        scatterStumps(Math.min(w * 0.28, 280), h * 0.74);
        showCinematic("CLEAN BOWLED!", "TIMBER — STUMPS SHATTERED", "out");
        return {
          badge: "CLEAN BOWLED!",
          commentary: "CLEAN BOWLED! Timber — stumps cartwheeling!",
        };
      }

      spawnBatsman("caught");
      const bx0 = Math.min(w * 0.25, 250);
      const by0 = h * 0.66;
      const catchX = Math.min(w * 0.72, bx0 + w * 0.38);
      const catchY = h * 0.78 - 90;
      const framesToCatch = 45;
      const g = h * 0.00032;
      const vx = (catchX - bx0) / framesToCatch;
      const vy = (catchY - by0 - 0.5 * g * framesToCatch * framesToCatch) / framesToCatch;

      spawnFielder(catchX, catchY);
      launchBall({
        x: bx0,
        y: by0,
        vx,
        vy,
        gravity: g,
        drag: 1,
        radius: 8.5,
        trailColor: "#ff4757",
        maxTrail: 16,
        decay: 0.004,
      });
      showCinematic("CAUGHT OUT!", "SKYED IT — SAFE HANDS", "out");
      return {
        badge: "CAUGHT OUT!",
        commentary: "CAUGHT OUT! Skyed it straight into safe hands!",
      };
    },

    burstVictory() {
      // Minimal, classy dual-side party popper burst
      const palette = ["#10e587", "#fbbf24", "#60a5fa", "#f5f7fa"];
      emitParticles(w * 0.16, h * 0.62, palette, 16, 2.5, 8.5, 0.14);
      emitParticles(w * 0.84, h * 0.62, palette, 16, 2.5, 8.5, 0.14);
      emitRing(w * 0.5, h * 0.38, "#10e587", Math.min(w, h) * 0.36, 4);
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

    // Subtle geometric cricket bat (line art on dark obsidian)
    ctx.strokeStyle = "rgba(243, 246, 251, 0.16)";
    ctx.fillStyle = "rgba(16, 229, 135, 0.05)";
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

    // Fused stitched cricket ball orbiting gently beside the sweet spot (Mint/Blue hue)
    const bx = 26 + Math.cos(t * 0.008 + m.phase) * 5;
    const by = 4 + Math.sin(t * 0.008 + m.phase) * 5;
    ctx.strokeStyle = "rgba(0, 180, 255, 0.34)";
    ctx.fillStyle = "rgba(0, 180, 255, 0.1)";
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
    ctx.fillStyle = "rgba(16, 229, 135, 0.5)";
    ctx.font = '800 14px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(m.sym, bx, by);

    ctx.restore();
  }

  function spawnFielder(catchX, catchY) {
    fielders.length = 0;
    fielders.push({
      t: 0,
      catchX,
      catchY,
      startX: Math.min(w - 40, catchX + 52),
      groundY: h * 0.78,
      scale: Math.min(1.12, Math.max(0.75, w / 900)),
      caughtRinged: false,
    });
    ensureLoop();
  }

  function drawFielder(f) {
    const p = f.t;
    const move = easeOutCubic(Math.min(1, p / 0.56));
    const caught = p >= 0.56;
    const fade = p > 0.8 ? 1 - (p - 0.8) / 0.2 : Math.min(1, p * 8);

    const curX = f.startX + (f.catchX - f.startX) * move;
    const jumpArc = p < 0.65 ? Math.sin((p / 0.65) * Math.PI) * 18 : 0;
    const footY = f.groundY - jumpArc;

    if (caught && !f.caughtRinged) {
      f.caughtRinged = true;
      balls.length = 0; // Ball is cleanly held in fielder's hands!
      emitRing(f.catchX, f.catchY, "#ff4757", 48, 4);
    }

    ctx.save();
    ctx.translate(curX, footY);
    ctx.scale(f.scale, f.scale);
    ctx.globalAlpha = Math.max(0, fade * 0.94);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const lean = caught ? 2 : -10 * (1 - move);
    const hipX = lean * 0.4;
    const hipY = -34;
    const shoulderX = lean;
    const shoulderY = -66;

    // Legs (running stride -> planted)
    const stride = caught ? 10 : Math.sin(p * 26) * 14;
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10 - stride * 0.4, 0);
    ctx.lineTo(hipX, hipY);
    ctx.lineTo(10 + stride * 0.4, 0);
    ctx.stroke();

    // Torso
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#ff4757";
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(shoulderX - 2, shoulderY - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Both arms reaching up to catch!
    const handX = caught ? 0 : (f.catchX - curX) * 0.35;
    const handY = shoulderY - (caught ? 24 : 18 * move);
    ctx.strokeStyle = "#f3f6fb";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 4, shoulderY + 4);
    ctx.lineTo(handX - 5, handY);
    ctx.moveTo(shoulderX + 4, shoulderY + 4);
    ctx.lineTo(handX + 5, handY);
    ctx.stroke();

    // Ball held in hands once caught
    if (caught) {
      ctx.fillStyle = "#ff4757";
      ctx.strokeStyle = "#f3f6fb";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(handX, handY - 3, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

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
        ctx.strokeStyle = "rgba(0, 180, 255, 0.18)";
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
        ctx.fillStyle = "rgba(16, 229, 135, 0.42)";
        ctx.strokeStyle = "rgba(16, 229, 135, 0.7)";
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
          ? `rgba(16, 229, 135, ${g.alpha * 1.1})`
          : `rgba(243, 246, 251, ${g.alpha * 0.85})`;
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
