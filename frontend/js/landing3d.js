// 3D Scroll-Driven Cricket Animation (Three.js) — Realistic Stadium, Shadows & Ball-POV
(function () {
  function createGrassTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");
    const stripes = 20;
    const w = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#0f633f" : "#0b4e31";
      ctx.fillRect(i * w, 0, w, c.height);
    }
    // Fine mowed turf grain
    for (let i = 0; i < 12000; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.065)";
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    return tex;
  }

  function createPitchTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d5b47a";
    ctx.fillRect(0, 0, 512, 1024);

    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(115,80,35,0.1)" : "rgba(255,245,220,0.06)";
      ctx.fillRect(Math.random() * 512, Math.random() * 1024, 3, 5);
    }
    // Bowler & batsman footmarks + good-length wear
    [
      [256, 725, 68, "rgba(105,72,32,0.26)"],
      [190, 910, 52, "rgba(95,65,28,0.22)"],
      [320, 120, 52, "rgba(95,65,28,0.2)"],
    ].forEach(([x, y, r, col]) => {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(105,72,32,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });

    // Crisp white creases
    ctx.strokeStyle = "#f8fcf9";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(32, 70);
    ctx.lineTo(480, 70);
    ctx.moveTo(32, 128);
    ctx.lineTo(480, 128);
    ctx.moveTo(32, 896);
    ctx.lineTo(480, 896);
    ctx.moveTo(32, 954);
    ctx.lineTo(480, 954);
    ctx.moveTo(56, 25);
    ctx.lineTo(56, 150);
    ctx.moveTo(456, 25);
    ctx.lineTo(456, 150);
    ctx.moveTo(56, 874);
    ctx.lineTo(56, 999);
    ctx.moveTo(456, 874);
    ctx.lineTo(456, 999);
    ctx.stroke();

    return new THREE.CanvasTexture(c);
  }

  function createBallTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#7f1d1d");
    grad.addColorStop(0.35, "#b91c1c");
    grad.addColorStop(0.5, "#dc2626");
    grad.addColorStop(0.65, "#b91c1c");
    grad.addColorStop(1, "#7f1d1d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Subtle leather grain
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
    }

    // Center dark seam groove + double-row raised white stitching
    ctx.fillStyle = "rgba(35, 5, 5, 0.55)";
    ctx.fillRect(0, 121, 512, 14);
    ctx.fillStyle = "#f8fafc";
    for (let x = 0; x < 512; x += 14) {
      ctx.fillRect(x, 118, 8, 4);
      ctx.fillRect(x + 4, 134, 8, 4);
    }
    return new THREE.CanvasTexture(c);
  }

  function createCrowdTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#062117";
    ctx.fillRect(0, 0, 1024, 128);
    const palette = ["#ffc928", "#f3faf5", "#16a34a", "#dc2626", "#38bdf8", "#0e5b3a"];
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = palette[i % palette.length];
      ctx.globalAlpha = 0.25 + (i % 5) * 0.12;
      ctx.fillRect(Math.random() * 1024, 16 + Math.random() * 96, 3, 5);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(6, 1);
    return tex;
  }

  function buildStumps(THREE) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xe6c78b, roughness: 0.42 });
    const bailMat = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.3 });
    const stumpGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.72, 12);
    [-0.11, 0, 0.11].forEach((x) => {
      const m = new THREE.Mesh(stumpGeo, woodMat);
      m.position.set(x, 0.36, 0);
      m.castShadow = true;
      group.add(m);
    });
    const bailGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.105, 8);
    bailGeo.rotateZ(Math.PI / 2);
    [-0.055, 0.055].forEach((x) => {
      const b = new THREE.Mesh(bailGeo, bailMat);
      b.position.set(x, 0.73, 0);
      b.castShadow = true;
      group.add(b);
    });
    return group;
  }

  function buildBatsman(THREE) {
    const root = new THREE.Group();

    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x0e5b3a, roughness: 0.52 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: 0x0a422a, roughness: 0.58 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.32 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f5, roughness: 0.46 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd19a72, roughness: 0.58 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x06281b, roughness: 0.25, metalness: 0.3 });
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, roughness: 0.2, metalness: 0.85 });
    const willowMat = new THREE.MeshStandardMaterial({ color: 0xead0a4, roughness: 0.4 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });

    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.94, 0);
    root.add(pelvis);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, 0, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 10), trouserMat);
      thigh.position.y = -0.2;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.42;
      const kneeRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.09, 10), padMat);
      kneeRoll.rotation.z = Math.PI / 2;
      kneeRoll.castShadow = true;
      knee.add(kneeRoll);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.16), padMat);
      shin.position.set(0, -0.22, 0.02);
      shin.castShadow = true;
      knee.add(shin);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.25), padMat);
      boot.position.set(0, -0.46, 0.05);
      boot.castShadow = true;
      knee.add(boot);

      hip.add(knee);
      return { hip, knee };
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    pelvis.add(leftLeg.hip, rightLeg.hip);

    const torso = new THREE.Group();
    pelvis.add(torso);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 12), jerseyMat);
    chest.position.y = 0.28;
    chest.scale.set(1.16, 1, 0.78);
    chest.castShadow = true;
    torso.add(chest);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.27), goldMat);
    stripe.position.set(0, 0.34, 0);
    torso.add(stripe);

    const head = new THREE.Group();
    head.position.set(0, 0.66, 0);
    torso.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), skinMat);
    skull.castShadow = true;
    head.add(skull);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64),
      helmetMat
    );
    helmet.position.y = 0.02;
    helmet.castShadow = true;
    head.add(helmet);

    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.02, 0.12), goldMat);
    peak.position.set(0, 0.05, 0.13);
    peak.rotation.x = 0.2;
    head.add(peak);

    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 14, Math.PI), grilleMat);
    grille.position.set(0, -0.03, 0.09);
    grille.rotation.x = Math.PI * 0.55;
    head.add(grille);

    const armsRig = new THREE.Group();
    armsRig.position.set(0, 0.44, 0.06);
    torso.add(armsRig);

    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 6, 10), jerseyMat);
    leftArm.position.set(-0.22, -0.14, 0.12);
    leftArm.rotation.set(-0.7, 0, -0.25);
    leftArm.castShadow = true;
    armsRig.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 6, 10), jerseyMat);
    rightArm.position.set(0.22, -0.14, 0.12);
    rightArm.rotation.set(-0.7, 0, 0.25);
    rightArm.castShadow = true;
    armsRig.add(rightArm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 10), padMat);
    glove.position.set(0, -0.26, 0.26);
    glove.castShadow = true;
    armsRig.add(glove);

    const batPivot = new THREE.Group();
    batPivot.position.set(0, -0.26, 0.26);
    armsRig.add(batPivot);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.28, 10), gripMat);
    handle.position.y = -0.12;
    handle.castShadow = true;
    batPivot.add(handle);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.58, 0.044), willowMat);
    blade.position.y = -0.54;
    blade.castShadow = true;
    batPivot.add(blade);

    const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.048), goldMat);
    sticker.position.y = -0.52;
    batPivot.add(sticker);

    return { root, pelvis, torso, head, leftLeg, rightLeg, armsRig, batPivot };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  window.initLanding3D = function initLanding3D(options) {
    const onFrame = options && typeof options.onFrame === "function" ? options.onFrame : null;
    const canvas = document.getElementById("story-3d-canvas");
    const stage = document.querySelector(".pitch-stage");
    const hud = document.getElementById("story-3d-hud");
    if (!canvas || !stage || !window.THREE) {
      return null;
    }

    const THREE = window.THREE;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch (_e) {
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x051a12);
    scene.fog = new THREE.FogExp2(0x051a12, 0.0115);

    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.08, 150);

    // Stadium Lighting + Real Shadow Casting
    const hemi = new THREE.HemisphereLight(0xe6fff2, 0x072b1c, 0.95);
    scene.add(hemi);

    const floodMain = new THREE.DirectionalLight(0xfff8e7, 1.85);
    floodMain.position.set(16, 26, -14);
    floodMain.castShadow = true;
    floodMain.shadow.mapSize.set(1024, 1024);
    floodMain.shadow.camera.near = 4;
    floodMain.shadow.camera.far = 75;
    floodMain.shadow.camera.left = -28;
    floodMain.shadow.camera.right = 28;
    floodMain.shadow.camera.top = 28;
    floodMain.shadow.camera.bottom = -28;
    scene.add(floodMain);

    const floodRim = new THREE.DirectionalLight(0xa7f3d0, 0.7);
    floodRim.position.set(-20, 14, 18);
    scene.add(floodRim);

    // Outfield Grass
    const grassTex = createGrassTexture(THREE);
    const outfield = new THREE.Mesh(
      new THREE.CircleGeometry(46, 64),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.76, metalness: 0.04 })
    );
    outfield.rotation.x = -Math.PI / 2;
    outfield.receiveShadow = true;
    scene.add(outfield);

    // 30-yard fielding circle
    const innerCircle = new THREE.Mesh(
      new THREE.RingGeometry(18.8, 19.02, 64),
      new THREE.MeshBasicMaterial({ color: 0xeaf7ef, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    innerCircle.rotation.x = -Math.PI / 2;
    innerCircle.position.y = 0.012;
    scene.add(innerCircle);

    // Segmented 3D Boundary Cushions (at r = 38)
    const cushionMatGold = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.38 });
    const cushionMatGreen = new THREE.MeshStandardMaterial({ color: 0x0e5b3a, roughness: 0.45 });
    const cushionGeo = new THREE.BoxGeometry(2.1, 0.42, 0.48);
    let targetCushion = null;
    const cushionCount = 96;
    for (let i = 0; i < cushionCount; i++) {
      const a = (i / cushionCount) * Math.PI * 2;
      const cx = Math.cos(a) * 38;
      const cz = Math.sin(a) * 38;
      const seg = new THREE.Mesh(cushionGeo, i % 2 === 0 ? cushionMatGold : cushionMatGreen);
      seg.position.set(cx, 0.21, cz);
      seg.lookAt(0, 0.21, 0);
      seg.castShadow = true;
      seg.receiveShadow = true;
      scene.add(seg);
      // Closest cushion to impact (-23.6, -29.8)
      const dx = cx - -23.6;
      const dz = cz - -29.8;
      if (dx * dx + dz * dz < 2.2) {
        targetCushion = seg;
      }
    }

    // Stadium Crowd Bowl + Floodlight Towers + Volumetric Beams
    const crowdTex = createCrowdTexture(THREE);
    const standRing = new THREE.Mesh(
      new THREE.CylinderGeometry(45, 42.5, 4.2, 64, 1, true),
      new THREE.MeshStandardMaterial({ map: crowdTex, side: THREE.DoubleSide, roughness: 0.85 })
    );
    standRing.position.y = 2.1;
    scene.add(standRing);

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x133829, roughness: 0.7 });
    const lightPanelMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    [
      [-32, -32],
      [32, -32],
      [-34, 28],
      [34, 28],
    ].forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 22, 8), towerMat);
      pole.position.set(tx, 11, tz);
      scene.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.5, 0.45), lightPanelMat);
      head.position.set(tx, 22, tz);
      head.lookAt(0, 0, 0);
      scene.add(head);

      const beam = new THREE.Mesh(new THREE.ConeGeometry(12, 34, 16, 1, true), beamMat);
      beam.position.set(tx * 0.65, 11, tz * 0.65);
      beam.lookAt(0, 0, 0);
      beam.rotateX(-Math.PI / 2);
      scene.add(beam);
    });

    // 22-Yard Pitch Strip
    const pitchTex = createPitchTexture(THREE);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(3.05, 22.4),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.9 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.015;
    pitch.receiveShadow = true;
    scene.add(pitch);

    // Stumps
    const bowlerStumps = buildStumps(THREE);
    bowlerStumps.position.set(0, 0, -10.0);
    scene.add(bowlerStumps);

    const strikerStumps = buildStumps(THREE);
    strikerStumps.position.set(0, 0, 10.0);
    scene.add(strikerStumps);

    // 3D Articulated Batsman
    const batsman = buildBatsman(THREE);
    batsman.root.position.set(-0.42, 0, 8.95);
    batsman.root.rotation.y = Math.PI * 0.62;
    scene.add(batsman.root);

    // 3D Leather Cricket Ball + Raised Seam Ring
    const ballTex = createBallTexture(THREE);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 24, 24),
      new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.24, metalness: 0.1 })
    );
    ball.castShadow = true;
    scene.add(ball);

    const seamBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.114, 0.008, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
    );
    ball.add(seamBand);

    // Impact shockwave ring
    const impactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.34, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc928,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    scene.add(impactRing);

    // Outfield turf/spark particles kicked up on bounce & bat strike
    const sparkCount = 18;
    const sparks = [];
    const sparkGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const sparkMatGold = new THREE.MeshBasicMaterial({ color: 0xffc928, transparent: true, opacity: 0 });
    const sparkMatTurf = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0 });
    for (let i = 0; i < sparkCount; i++) {
      const m = new THREE.Mesh(sparkGeo, i < 10 ? sparkMatGold : sparkMatTurf);
      m.visible = false;
      scene.add(m);
      sparks.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 2.8,
        vy: 0.6 + Math.random() * 1.8,
        vz: (Math.random() - 0.5) * 2.8,
      });
    }

    // Subtle speed streaks for high-velocity Ball POV
    const streakGroup = new THREE.Group();
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xf3faf5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const streakGeo = new THREE.CylinderGeometry(0.005, 0.005, 1.4, 4);
    streakGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Mesh(streakGeo, streakMat);
      const ang = (i / 10) * Math.PI * 2;
      s.position.set(Math.cos(ang) * 0.62, Math.sin(ang) * 0.36, -1.2 - (i % 3) * 0.6);
      streakGroup.add(s);
    }
    camera.add(streakGroup);
    scene.add(camera);

    function resize() {
      const w = stage.clientWidth || 640;
      const h = stage.clientHeight || 320;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();

    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(stage);
    } else {
      window.addEventListener("resize", resize);
    }

    const ballPos = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3();

    function getBallPosition(p, out) {
      if (p <= 0.24) {
        const t = p / 0.24;
        out.x = lerp(0.28, -0.04, t);
        out.z = lerp(-9.4, 4.2, t);
        out.y = lerp(2.05, 0.12, t * t);
      } else if (p <= 0.41) {
        const t = (p - 0.24) / 0.17;
        out.x = lerp(-0.04, -0.08, t);
        out.z = lerp(4.2, 8.32, t);
        out.y = 0.12 + Math.sin(t * Math.PI * 0.52) * 0.62;
      } else {
        const t = clamp01((p - 0.41) / 0.53);
        const easeOut = 1 - Math.pow(1 - t, 1.42);
        out.x = lerp(-0.08, -23.6, easeOut);
        out.z = lerp(8.32, -29.8, easeOut);
        if (t < 0.32) {
          const b = t / 0.32;
          out.y = Math.max(0.115, 0.72 * (1 - b * b));
        } else if (t < 0.62) {
          const b = (t - 0.32) / 0.3;
          out.y = 0.115 + Math.sin(b * Math.PI) * 0.26;
        } else {
          out.y = 0.115;
        }
      }
      return out;
    }

    function updatePose(p) {
      const backlift = smoothstep(0.05, 0.35, p);
      const swing = smoothstep(0.36, 0.46, p);
      const follow = smoothstep(0.46, 0.62, p);

      const stride = smoothstep(0.18, 0.42, p);
      batsman.pelvis.position.y = lerp(0.94, 0.84, stride);
      batsman.leftLeg.hip.rotation.z = lerp(0.08, 0.46, stride);
      batsman.leftLeg.knee.rotation.z = lerp(-0.1, -0.5, stride);
      batsman.rightLeg.hip.rotation.z = lerp(-0.08, -0.32, stride);

      batsman.torso.rotation.y = lerp(0.1, -0.25, backlift) + lerp(0, 0.88, swing);
      batsman.torso.rotation.z = lerp(-0.06, -0.25, swing);

      // Head tracks the incoming ball and stays over the front knee at impact
      batsman.head.rotation.y = lerp(0.28, -0.18, smoothstep(0.1, 0.44, p));
      batsman.head.rotation.x = lerp(0.05, 0.18, smoothstep(0.2, 0.44, p));

      const armPitch = lerp(-0.15, -0.88, backlift) + lerp(0, 1.58, swing) + lerp(0, 0.35, follow);
      batsman.armsRig.rotation.x = armPitch;
      batsman.armsRig.rotation.y = lerp(0.15, -0.35, backlift) + lerp(0, 0.78, swing);
      batsman.batPivot.rotation.x = lerp(0.35, -0.72, backlift) + lerp(0, 1.68, swing);
    }

    function updateSparks(p) {
      // Gold sparks at bat impact (p = 0.41..0.52)
      const hitActive = p >= 0.41 && p <= 0.52;
      const bounceActive = p >= 0.57 && p <= 0.67;
      sparkMatGold.opacity = hitActive ? 1 - (p - 0.41) / 0.11 : 0;
      sparkMatTurf.opacity = bounceActive ? 1 - (p - 0.57) / 0.1 : 0;

      for (let i = 0; i < sparkCount; i++) {
        const sp = sparks[i];
        if (i < 10) {
          sp.mesh.visible = hitActive;
          if (hitActive) {
            const dt = (p - 0.41) * 4.2;
            sp.mesh.position.set(
              -0.08 + sp.vx * dt,
              0.72 + sp.vy * dt - 2.4 * dt * dt,
              8.32 + sp.vz * dt
            );
          }
        } else {
          sp.mesh.visible = bounceActive;
          if (bounceActive) {
            const dt = (p - 0.57) * 4.0;
            sp.mesh.position.set(
              -7.5 + sp.vx * dt,
              0.12 + sp.vy * dt - 2.2 * dt * dt,
              -3.8 + sp.vz * dt
            );
          }
        }
      }
    }

    function renderProgress(rawP) {
      const p = clamp01(rawP);
      getBallPosition(p, ballPos);
      ball.position.copy(ballPos);

      // Realistic seam spin
      ball.rotation.x = -p * 56;
      ball.rotation.y = p * 14;
      ball.rotation.z = p * 22;

      updatePose(p);
      updateSparks(p);

      // Cushion recoil at boundary impact (p >= 0.935)
      if (targetCushion) {
        const recoil = smoothstep(0.935, 0.985, p);
        targetCushion.rotation.x = -recoil * 0.42;
      }

      // Impact ring at bat hit or boundary crash
      if (p >= 0.405 && p <= 0.495) {
        const k = (p - 0.405) / 0.09;
        impactRing.position.set(-0.08, 0.72, 8.32);
        impactRing.lookAt(camera.position);
        impactRing.scale.setScalar(1 + k * 4.5);
        impactRing.material.opacity = (1 - k) * 0.9;
      } else if (p >= 0.93) {
        const k = (p - 0.93) / 0.07;
        impactRing.position.set(-23.6, 0.28, -29.8);
        impactRing.lookAt(camera.position);
        impactRing.scale.setScalar(1.5 + k * 6.5);
        impactRing.material.opacity = (1 - k) * 0.95;
      } else {
        impactRing.material.opacity = 0;
      }

      // Speed streaks fade in during fast Ball-POV chase
      const povSpeed = smoothstep(0.46, 0.58, p) * (1 - smoothstep(0.9, 0.96, p));
      streakMat.opacity = povSpeed * 0.28;
      streakGroup.position.z = (p * 18) % 1.2;

      // Dynamic Camera:
      // 0.00 -> 0.41: Broadcast delivery tracking down the pitch
      // 0.41 -> 0.52: Whip transition into grass-skimming Ball POV
      // 0.52 -> 1.00: Low-angle Ball POV racing across mowed turf into the boundary cushion
      if (p <= 0.41) {
        const t = p / 0.41;
        camPos.set(lerp(1.45, 1.65, t), lerp(2.1, 1.45, t), lerp(-12.5, 4.2, t));
        camTarget.set(
          lerp(ballPos.x, -0.25, smoothstep(0.2, 0.41, p)),
          lerp(ballPos.y, 0.85, smoothstep(0.2, 0.41, p)),
          lerp(ballPos.z, 8.8, smoothstep(0.2, 0.41, p))
        );
        camera.fov = lerp(48, 52, t);
      } else {
        const dirX = -0.525;
        const dirZ = -0.851;
        // Lateral right-hand vector for slight over-the-shoulder ball framing
        const latX = -dirZ;
        const latZ = dirX;
        const povBlend = smoothstep(0.41, 0.52, p);

        // Micro camera shake when ball skips off the outfield turf
        const bounceJolt =
          Math.exp(-Math.pow((p - 0.58) * 32, 2)) * 0.035 +
          Math.exp(-Math.pow((p - 0.74) * 32, 2)) * 0.025;

        const chaseDist = lerp(1.65, 1.22, smoothstep(0.45, 0.88, p));
        const povCamX = ballPos.x - dirX * chaseDist + latX * 0.24;
        const povCamZ = ballPos.z - dirZ * chaseDist + latZ * 0.24;
        const povCamY = Math.max(0.28, ballPos.y + 0.26) + bounceJolt;

        camPos.set(
          lerp(1.65, povCamX, povBlend),
          lerp(1.45, povCamY, povBlend),
          lerp(4.2, povCamZ, povBlend)
        );
        camTarget.set(
          lerp(-0.2, ballPos.x + dirX * 9.5, povBlend),
          lerp(0.75, 0.24, povBlend),
          lerp(8.3, ballPos.z + dirZ * 9.5, povBlend)
        );
        camera.fov = lerp(52, 68, povBlend) - smoothstep(0.92, 1.0, p) * 6;
      }

      camera.updateProjectionMatrix();
      camera.position.copy(camPos);
      camera.lookAt(camTarget);
      renderer.render(scene, camera);

      if (hud) {
        if (p < 0.36) hud.textContent = "DELIVERY • 148 KM/H";
        else if (p < 0.48) hud.textContent = "SWEET SPOT • COVER DRIVE";
        else if (p < 0.93) hud.textContent = "BALL POV • RACING TO BOUNDARY";
        else hud.textContent = "FOUR! +4 RUNS";
      }
    }

    let targetP = 0;
    let currentP = 0;
    let rafId = 0;
    let lastTime = 0;
    const MAX_SPEED_PER_SEC = 0.44; // Prevents teleporting on fast trackpad/wheel flicks

    function tick(now) {
      rafId = 0;
      if (!document.body.classList.contains("on-landing")) {
        lastTime = 0;
        return;
      }
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;

      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0003) {
        currentP = targetP;
        renderProgress(currentP);
        if (onFrame) onFrame(currentP);
        lastTime = 0;
        return;
      }

      // Framerate-independent exponential damping + max-velocity clamp
      const damped = THREE.MathUtils.damp(currentP, targetP, 6.2, dt);
      const maxStep = MAX_SPEED_PER_SEC * dt;
      const step = Math.max(-maxStep, Math.min(maxStep, damped - currentP));
      currentP = clamp01(currentP + step);

      renderProgress(currentP);
      if (onFrame) onFrame(currentP);
      rafId = window.requestAnimationFrame(tick);
    }

    function setTargetProgress(p) {
      targetP = clamp01(p);
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    }

    renderProgress(0);
    if (onFrame) onFrame(0);
    return { renderProgress, setTargetProgress };
  };
})();
