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

  // Sculpted organic anatomical geometry helpers (no Lego/box primitives)
  function createLatheLimb(THREE, rTop, rMid, rBot, len, alignZ) {
    const h = len * 0.5;
    const pts = [
      new THREE.Vector2(0.001, -h),
      new THREE.Vector2(rBot, -h + 0.018),
      new THREE.Vector2(rMid, 0),
      new THREE.Vector2(rTop, h - 0.018),
      new THREE.Vector2(0.001, h),
    ];
    const geo = new THREE.LatheGeometry(pts, 14);
    if (alignZ) geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function createTorsoGeo(THREE) {
    const pts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.148, 0.03),
      new THREE.Vector2(0.132, 0.16), // tapered athletic waist
      new THREE.Vector2(0.168, 0.34), // ribcage
      new THREE.Vector2(0.192, 0.45), // broad shoulders
      new THREE.Vector2(0.072, 0.52), // traps to neck
      new THREE.Vector2(0.001, 0.53),
    ];
    const geo = new THREE.LatheGeometry(pts, 18);
    geo.computeVertexNormals();
    return geo;
  }

  function createSculptedHead(THREE, skinMat, hairMat) {
    const head = new THREE.Group();
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), skinMat);
    cranium.scale.set(0.86, 1.06, 0.96);
    cranium.castShadow = true;
    head.add(cranium);

    // Sculpted jaw & chin
    const jaw = new THREE.Mesh(createLatheLimb(THREE, 0.088, 0.072, 0.042, 0.11, false), skinMat);
    jaw.position.set(0, -0.06, 0.018);
    jaw.scale.set(0.88, 1, 0.95);
    head.add(jaw);

    // Nose bridge
    const nose = new THREE.Mesh(createLatheLimb(THREE, 0.01, 0.014, 0.016, 0.045, false), skinMat);
    nose.position.set(0, -0.01, 0.102);
    nose.rotation.x = -0.22;
    head.add(nose);

    // Ears
    [-0.095, 0.095].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
      ear.scale.set(0.45, 1.15, 0.75);
      ear.position.set(ex, -0.01, 0);
      head.add(ear);
    });

    if (hairMat) {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.114, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      );
      hair.scale.set(0.88, 1.06, 0.98);
      hair.position.set(0, 0.012, -0.008);
      head.add(hair);
    }
    return head;
  }

  function createCricketBoot(THREE, bootMat, accentMat) {
    const boot = new THREE.Group();
    const sole = new THREE.Mesh(createLatheLimb(THREE, 0.048, 0.056, 0.044, 0.23, true), bootMat);
    sole.scale.set(1.05, 0.65, 1);
    sole.position.set(0, 0.032, 0.045);
    sole.castShadow = true;
    boot.add(sole);

    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.07, 12), accentMat);
    heel.position.set(0, 0.045, -0.035);
    boot.add(heel);
    return boot;
  }

  function buildBatsman(THREE) {
    const root = new THREE.Group();

    // Team India Uniform & Realistic Equipment Materials
    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.58 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.62 });
    const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.34 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.46 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68b63, roughness: 0.58 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.8 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x0f2454, roughness: 0.22, metalness: 0.28 });
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
    const willowMat = new THREE.MeshStandardMaterial({ color: 0xedd3a6, roughness: 0.38 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72 });

    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.94, 0);
    root.add(pelvis);

    const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), trouserMat);
    hipMesh.scale.set(1.06, 0.72, 0.78);
    hipMesh.castShadow = true;
    pelvis.add(hipMesh);

    const thighGeo = createLatheLimb(THREE, 0.088, 0.078, 0.062, 0.42, false);
    const shinPadGeo = createLatheLimb(THREE, 0.084, 0.078, 0.062, 0.41, false);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.125, -0.02, 0);

      const thigh = new THREE.Mesh(thighGeo, trouserMat);
      thigh.position.y = -0.21;
      thigh.castShadow = true;
      hip.add(thigh);

      // Saffron side piping along trouser
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8), saffronMat);
      pipe.position.set(side * 0.078, -0.2, 0);
      hip.add(pipe);

      const knee = new THREE.Group();
      knee.position.y = -0.42;

      // Contoured batting pad with rounded knee rolls & curved straps
      [-0.02, 0.025, 0.065].forEach((ky, idx) => {
        const roll = new THREE.Mesh(
          new THREE.CylinderGeometry(0.072 - idx * 0.005, 0.072 - idx * 0.005, 0.11, 12),
          padMat
        );
        roll.rotation.z = Math.PI / 2;
        roll.position.set(0, ky, 0.032);
        roll.castShadow = true;
        knee.add(roll);
      });

      const shinPad = new THREE.Mesh(shinPadGeo, padMat);
      shinPad.position.set(0, -0.21, 0.018);
      shinPad.scale.set(0.95, 1, 1.08);
      shinPad.castShadow = true;
      knee.add(shinPad);

      [-0.12, -0.28].forEach((sy) => {
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 6, 16), strapMat);
        strap.rotation.x = Math.PI / 2;
        strap.position.set(0, sy, 0.015);
        knee.add(strap);
      });

      const boot = createCricketBoot(THREE, padMat, saffronMat);
      boot.position.y = -0.47;
      knee.add(boot);

      hip.add(knee);
      return { hip, knee };
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    pelvis.add(leftLeg.hip, rightLeg.hip);

    // Sculpted Athletic Torso (India Blue jersey + saffron collar & chest stripe)
    const torso = new THREE.Group();
    pelvis.add(torso);

    const chest = new THREE.Mesh(createTorsoGeo(THREE), jerseyMat);
    chest.scale.set(1.12, 1, 0.72);
    chest.castShadow = true;
    torso.add(chest);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.018, 8, 18), saffronMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.52;
    torso.add(collar);

    const chestBand = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 8, 22), saffronMat);
    chestBand.rotation.x = Math.PI / 2;
    chestBand.scale.set(1.08, 0.74, 1);
    chestBand.position.y = 0.34;
    torso.add(chestBand);

    // Neck + Sculpted Head + Team India Navy Helmet
    const neck = new THREE.Mesh(createLatheLimb(THREE, 0.052, 0.056, 0.064, 0.11, false), skinMat);
    neck.position.y = 0.55;
    torso.add(neck);

    const head = createSculptedHead(THREE, skinMat, hairMat);
    head.position.set(0, 0.67, 0);
    torso.add(head);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      helmetMat
    );
    helmet.scale.set(0.92, 1.04, 1.02);
    helmet.position.y = 0.025;
    helmet.castShadow = true;
    head.add(helmet);

    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 14), goldMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 0.095, 0.122);
    head.add(crest);

    const peak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.125, 0.012, 16, 1, false, -0.75, 1.5),
      helmetMat
    );
    peak.position.set(0, 0.048, 0.065);
    peak.rotation.x = 0.18;
    head.add(peak);

    [-0.018, -0.052].forEach((gy) => {
      const bar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.006, 6, 18, Math.PI), grilleMat);
      bar.position.set(0, gy, 0.075);
      bar.rotation.x = Math.PI * 0.52;
      head.add(bar);
    });

    // Shoulder sockets for 2-bone IK arms
    const leftShoulder = new THREE.Object3D();
    leftShoulder.position.set(-0.205, 0.44, 0.01);
    torso.add(leftShoulder);

    const rightShoulder = new THREE.Object3D();
    rightShoulder.position.set(0.205, 0.44, 0.01);
    torso.add(rightShoulder);

    const upperArmGeo = createLatheLimb(THREE, 0.054, 0.048, 0.042, 0.29, true);
    const foreArmGeo = createLatheLimb(THREE, 0.044, 0.039, 0.03, 0.27, true);

    function makeLimbMeshes() {
      const upper = new THREE.Mesh(upperArmGeo, jerseyMat);
      upper.castShadow = true;

      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.043, 12, 12), jerseyMat);
      elbow.castShadow = true;

      const fore = new THREE.Mesh(foreArmGeo, skinMat);
      fore.castShadow = true;

      const gloveGroup = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), padMat);
      palm.scale.set(0.95, 0.85, 1.25);
      palm.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.055, 12), saffronMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.z = -0.045;
      gloveGroup.add(palm, cuff);

      root.add(upper, elbow, fore, gloveGroup);
      return { upper, elbow, fore, glove: gloveGroup };
    }
    const leftArm = makeLimbMeshes();
    const rightArm = makeLimbMeshes();

    // Two-Handed English Willow Bat in root space
    const batGroup = new THREE.Group();
    root.add(batGroup);

    const topHandAnchor = new THREE.Object3D();
    topHandAnchor.position.set(0, 0.055, 0);
    batGroup.add(topHandAnchor);

    const bottomHandAnchor = new THREE.Object3D();
    bottomHandAnchor.position.set(0, -0.055, 0);
    batGroup.add(bottomHandAnchor);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.28, 12), gripMat);
    handle.castShadow = true;
    batGroup.add(handle);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.58, 0.042), willowMat);
    blade.position.y = -0.43;
    blade.castShadow = true;
    batGroup.add(blade);

    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.023, 0.54, 10), willowMat);
    spine.position.set(0, -0.43, -0.018);
    batGroup.add(spine);

    const stickerBlue = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.16, 0.046), jerseyMat);
    stickerBlue.position.y = -0.39;
    batGroup.add(stickerBlue);

    const stickerSaffron = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.048, 0.048), saffronMat);
    stickerSaffron.position.y = -0.49;
    batGroup.add(stickerSaffron);

    return {
      root,
      pelvis,
      torso,
      head,
      leftLeg,
      rightLeg,
      leftShoulder,
      rightShoulder,
      leftArm,
      rightArm,
      batGroup,
      topHandAnchor,
      bottomHandAnchor,
    };
  }

  function buildFielder(THREE) {
    const root = new THREE.Group();

    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9916b, roughness: 0.58 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.8 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.46 });

    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.94, 0);
    root.add(pelvis);

    const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), trouserMat);
    hipMesh.scale.set(1.04, 0.72, 0.78);
    hipMesh.castShadow = true;
    pelvis.add(hipMesh);

    const thighGeo = createLatheLimb(THREE, 0.084, 0.074, 0.056, 0.42, false);
    const shinGeo = createLatheLimb(THREE, 0.058, 0.054, 0.038, 0.42, false);

    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.12, -0.02, 0);

      const thigh = new THREE.Mesh(thighGeo, trouserMat);
      thigh.position.y = -0.21;
      thigh.castShadow = true;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.42;

      const shin = new THREE.Mesh(shinGeo, trouserMat);
      shin.position.y = -0.21;
      shin.castShadow = true;
      knee.add(shin);

      const boot = createCricketBoot(THREE, bootMat, accentMat);
      boot.position.y = -0.45;
      knee.add(boot);

      hip.add(knee);
      return { hip, knee };
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    pelvis.add(leftLeg.hip, rightLeg.hip);

    const torso = new THREE.Group();
    pelvis.add(torso);

    const chest = new THREE.Mesh(createTorsoGeo(THREE), jerseyMat);
    chest.scale.set(1.1, 1, 0.72);
    chest.castShadow = true;
    torso.add(chest);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.016, 8, 16), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.52;
    torso.add(collar);

    const chestBand = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.016, 8, 22), accentMat);
    chestBand.rotation.x = Math.PI / 2;
    chestBand.scale.set(1.06, 0.74, 1);
    chestBand.position.y = 0.34;
    torso.add(chestBand);

    const neck = new THREE.Mesh(createLatheLimb(THREE, 0.05, 0.054, 0.062, 0.1, false), skinMat);
    neck.position.y = 0.55;
    torso.add(neck);

    const head = createSculptedHead(THREE, skinMat, hairMat);
    head.position.set(0, 0.66, 0);
    torso.add(head);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      jerseyMat
    );
    cap.scale.set(0.92, 1.04, 1.02);
    cap.position.y = 0.02;
    cap.castShadow = true;
    head.add(cap);

    const capPeak = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.11, 0.01, 14, 1, false, -0.7, 1.4),
      accentMat
    );
    capPeak.position.set(0, 0.038, 0.065);
    capPeak.rotation.x = 0.14;
    head.add(capPeak);

    const upperArmGeo = createLatheLimb(THREE, 0.05, 0.044, 0.038, 0.27, false);
    const foreArmGeo = createLatheLimb(THREE, 0.04, 0.035, 0.026, 0.25, false);

    function makeArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.2, 0.44, 0.01);

      const upper = new THREE.Mesh(upperArmGeo, jerseyMat);
      upper.position.y = -0.135;
      upper.castShadow = true;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.27;
      const fore = new THREE.Mesh(foreArmGeo, skinMat);
      fore.position.y = -0.125;
      fore.castShadow = true;
      elbow.add(fore);

      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
      hand.scale.set(0.8, 1.35, 0.55);
      hand.position.y = -0.26;
      hand.castShadow = true;
      elbow.add(hand);

      shoulder.add(elbow);
      return { shoulder, elbow };
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    torso.add(leftArm.shoulder, rightArm.shoulder);

    return { root, pelvis, torso, head, leftLeg, rightLeg, leftArm, rightArm };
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

    // 3D Articulated Batsman (Team India Uniform, Side-On Cover Drive Stance)
    const batsman = buildBatsman(THREE);
    batsman.root.position.set(0.36, 0, 8.95);
    batsman.root.rotation.y = -Math.PI * 0.55;
    scene.add(batsman.root);

    // 3D Articulated Cover Fielder (sprints & dives across the ball's path, missing by inches)
    const fielder = buildFielder(THREE);
    fielder.root.position.set(-14.94, 0, -25.61);
    fielder.root.lookAt(-19.34, 0, -22.89);
    scene.add(fielder.root);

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

    const _shPos = new THREE.Vector3();
    const _handPos = new THREE.Vector3();
    const _mid = new THREE.Vector3();
    const _dir = new THREE.Vector3();
    const _perp = new THREE.Vector3();
    const _elbowPos = new THREE.Vector3();

    function solveTwoBoneIK(limb, shoulderObj, handAnchorObj, poleHint) {
      shoulderObj.getWorldPosition(_shPos);
      batsman.root.worldToLocal(_shPos);
      handAnchorObj.getWorldPosition(_handPos);
      batsman.root.worldToLocal(_handPos);

      const L1 = 0.29;
      const L2 = 0.27;
      _dir.subVectors(_handPos, _shPos);
      const dist = Math.max(0.1, Math.min(L1 + L2 - 0.008, _dir.length()));
      _dir.normalize();

      // Cosine law for elbow bend
      const cosA = (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist);
      const a = Math.max(-1, Math.min(1, cosA)) * L1;
      const h = Math.sqrt(Math.max(0.0001, L1 * L1 - a * a));

      _perp.copy(poleHint).addScaledVector(_dir, -poleHint.dot(_dir));
      if (_perp.lengthSq() < 0.0001) _perp.set(0, 1, 0);
      _perp.normalize();

      _elbowPos.copy(_shPos).addScaledVector(_dir, a).addScaledVector(_perp, h);

      _mid.addVectors(_shPos, _elbowPos).multiplyScalar(0.5);
      limb.upper.position.copy(_mid);
      limb.upper.lookAt(batsman.root.localToWorld(_elbowPos.clone()));

      limb.elbow.position.copy(_elbowPos);

      _mid.addVectors(_elbowPos, _handPos).multiplyScalar(0.5);
      limb.fore.position.copy(_mid);
      limb.fore.lookAt(batsman.root.localToWorld(_handPos.clone()));

      limb.glove.position.copy(_handPos);
      limb.glove.lookAt(batsman.root.localToWorld(_elbowPos.clone()));
    }

    const _poleL = new THREE.Vector3(-0.7, 0.25, 0.65);
    const _poleR = new THREE.Vector3(0.85, -0.1, -0.45);

    function updatePose(p) {
      const backlift = smoothstep(0.04, 0.34, p);
      const swing = smoothstep(0.35, 0.45, p);
      const follow = smoothstep(0.45, 0.64, p);

      // Authentic front-foot cover drive weight transfer (leftLeg = lead foot toward bowler)
      const stride = smoothstep(0.16, 0.42, p);
      batsman.pelvis.position.set(lerp(0, -0.22, stride), lerp(0.94, 0.82, stride), lerp(0, 0.08, stride));
      batsman.leftLeg.hip.rotation.set(lerp(0.04, 0.14, stride), 0, lerp(-0.1, -0.52, stride));
      batsman.leftLeg.knee.rotation.z = lerp(0.12, 0.58, stride);
      batsman.rightLeg.hip.rotation.set(lerp(-0.04, -0.1, stride), 0, lerp(0.1, 0.42, stride));
      batsman.rightLeg.knee.rotation.z = lerp(0.08, 0.18, stride);

      // Torso leans forward over the front knee and rotates into the cover drive
      batsman.torso.rotation.x = lerp(0.06, 0.24, stride) - lerp(0, 0.14, follow);
      batsman.torso.rotation.y = lerp(0.12, -0.32, backlift) + lerp(0, 0.78, swing);
      batsman.torso.rotation.z = lerp(0.04, -0.16, stride);

      // Head stays level, eyes tracking the pitched ball
      batsman.head.rotation.y = lerp(0.24, -0.22, smoothstep(0.1, 0.44, p));
      batsman.head.rotation.x = lerp(0.04, 0.14, smoothstep(0.2, 0.44, p));

      // Two-handed bat trajectory: stance -> high backlift -> crisp cover drive -> high follow-through
      const bx = lerp(0.12, 0.28, backlift) + lerp(0, -0.12, swing) + lerp(0, -0.24, follow);
      const by = lerp(0.76, 1.16, backlift) + lerp(0, -0.32, swing) + lerp(0, 0.56, follow);
      const bz = lerp(0.32, -0.12, backlift) + lerp(0, 0.62, swing) + lerp(0, -0.12, follow);
      batsman.batGroup.position.set(bx, by, bz);

      batsman.batGroup.rotation.x = lerp(0.22, -0.78, backlift) + lerp(0, 1.48, swing) + lerp(0, 0.62, follow);
      batsman.batGroup.rotation.y = lerp(0.1, -0.35, backlift) + lerp(0, 0.68, swing);
      batsman.batGroup.rotation.z = lerp(-0.12, -0.45, backlift) + lerp(0, 0.58, swing);

      batsman.root.updateMatrixWorld(true);
      solveTwoBoneIK(batsman.leftArm, batsman.leftShoulder, batsman.topHandAnchor, _poleL);
      solveTwoBoneIK(batsman.rightArm, batsman.rightShoulder, batsman.bottomHandAnchor, _poleR);
    }

    function updateFielder(p) {
      // Sprints perpendicularly across the ball's line -> dives at p=0.68..0.78 so fingertips miss by ~12cm!
      const sprint = smoothstep(0.42, 0.67, p);
      const dive = smoothstep(0.67, 0.80, p);
      const slide = smoothstep(0.80, 0.94, p);

      const fx = lerp(-14.94, -17.0, sprint) + lerp(0, -1.08, dive) + lerp(0, -0.28, slide);
      const fz = lerp(-25.61, -24.28, sprint) + lerp(0, 0.62, dive) + lerp(0, 0.16, slide);
      fielder.root.position.set(fx, 0, fz);

      // Dive arc height (rises off feet then lands & skids on turf)
      const diveAir = Math.sin(dive * Math.PI) * 0.36;
      fielder.pelvis.position.y = lerp(0.94, 0.86, sprint) * (1 - dive) + (0.19 + diveAir) * dive;

      // Body pitches forward into full-stretch horizontal dive
      fielder.pelvis.rotation.x = lerp(0.05, 0.34, sprint) + lerp(0, 1.14, dive);

      // Legs: running stride -> extended behind during dive
      const strideWave = Math.sin(sprint * Math.PI * 4) * 0.58 * (1 - dive);
      fielder.leftLeg.hip.rotation.x = strideWave - dive * 0.28;
      fielder.leftLeg.knee.rotation.x = Math.max(0, -strideWave * 0.6) + dive * 0.18;
      fielder.rightLeg.hip.rotation.x = -strideWave - dive * 0.18;
      fielder.rightLeg.knee.rotation.x = Math.max(0, strideWave * 0.6) + dive * 0.12;

      // Head stays up watching the ball flash inches past his fingertips
      fielder.head.rotation.x = lerp(0, -0.82, dive);

      // Arms: sprint pump -> right arm reaches full stretch toward ball!
      fielder.rightArm.shoulder.rotation.set(
        -strideWave * 0.8 - dive * 2.88,
        0,
        dive * 0.15
      );
      fielder.rightArm.elbow.rotation.x = lerp(-0.85, -0.04, dive);

      fielder.leftArm.shoulder.rotation.set(
        strideWave * 0.8 - dive * 1.45,
        0,
        -dive * 0.55
      );
      fielder.leftArm.elbow.rotation.x = lerp(-0.85, -0.35, dive);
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
      updateFielder(p);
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
