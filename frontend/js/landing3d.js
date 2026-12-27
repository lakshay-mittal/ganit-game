// 3D Scroll-Driven Cricket Animation (Three.js) for the Landing Page
(function () {
  function createGrassTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    const stripes = 16;
    const w = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#0e5b3a" : "#0b492e";
      ctx.fillRect(i * w, 0, w, c.height);
    }
    // Subtle turf grain
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    return tex;
  }

  function createPitchTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 1024;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d4b47c";
    ctx.fillRect(0, 0, 256, 1024);

    // Subtle pitch wear & grain
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(120,85,40,0.09)" : "rgba(255,245,220,0.06)";
      ctx.fillRect(Math.random() * 256, Math.random() * 1024, 3, 4);
    }
    // Good-length rough patch
    const g = ctx.createRadialGradient(128, 720, 6, 128, 720, 52);
    g.addColorStop(0, "rgba(110,78,38,0.22)");
    g.addColorStop(1, "rgba(110,78,38,0)");
    ctx.fillStyle = g;
    ctx.fillRect(60, 660, 136, 120);

    // Crease markings (bowling + popping + return creases)
    ctx.strokeStyle = "#f5faf7";
    ctx.lineWidth = 4;
    // Bowler end
    ctx.beginPath();
    ctx.moveTo(16, 70);
    ctx.lineTo(240, 70);
    ctx.moveTo(16, 128);
    ctx.lineTo(240, 128);
    // Striker end
    ctx.moveTo(16, 896);
    ctx.lineTo(240, 896);
    ctx.moveTo(16, 954);
    ctx.lineTo(240, 954);
    // Return creases
    ctx.moveTo(28, 25);
    ctx.lineTo(28, 150);
    ctx.moveTo(228, 25);
    ctx.lineTo(228, 150);
    ctx.moveTo(28, 874);
    ctx.lineTo(28, 999);
    ctx.moveTo(228, 874);
    ctx.lineTo(228, 999);
    ctx.stroke();

    return new THREE.CanvasTexture(c);
  }

  function createBallTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#991b1b");
    grad.addColorStop(0.5, "#dc2626");
    grad.addColorStop(1, "#7f1d1d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    // Leather sheen highlight
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 20, 256, 18);

    // White stitched seam around equator
    ctx.fillStyle = "#f8fafc";
    for (let x = 0; x < 256; x += 10) {
      ctx.fillRect(x, 58, 6, 3);
      ctx.fillRect(x + 2, 66, 6, 3);
    }
    return new THREE.CanvasTexture(c);
  }

  function buildStumps(THREE) {
    const group = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xe6c78b, roughness: 0.45 });
    const bailMat = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.35 });
    const stumpGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.72, 12);
    [-0.11, 0, 0.11].forEach((x) => {
      const m = new THREE.Mesh(stumpGeo, woodMat);
      m.position.set(x, 0.36, 0);
      group.add(m);
    });
    const bailGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.105, 8);
    bailGeo.rotateZ(Math.PI / 2);
    [-0.055, 0.055].forEach((x) => {
      const b = new THREE.Mesh(bailGeo, bailMat);
      b.position.set(x, 0.73, 0);
      group.add(b);
    });
    return group;
  }

  function buildBatsman(THREE) {
    const root = new THREE.Group();

    const jerseyMat = new THREE.MeshStandardMaterial({ color: 0x0e5b3a, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.35 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd19a72, roughness: 0.6 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x06281b, roughness: 0.3, metalness: 0.25 });
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.8 });
    const willowMat = new THREE.MeshStandardMaterial({ color: 0xe7cca0, roughness: 0.42 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.94, 0);
    root.add(pelvis);

    // Legs (thigh + knee pad + shin pad + boot)
    function makeLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.14, 0, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 6, 10), padMat);
      thigh.position.y = -0.2;
      hip.add(thigh);

      const knee = new THREE.Group();
      knee.position.y = -0.42;
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.16), padMat);
      shin.position.set(0, -0.22, 0.02);
      knee.add(shin);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.24), padMat);
      boot.position.set(0, -0.46, 0.05);
      knee.add(boot);

      hip.add(knee);
      return { hip, knee };
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    pelvis.add(leftLeg.hip, rightLeg.hip);

    // Torso
    const torso = new THREE.Group();
    pelvis.add(torso);
    const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.34, 8, 12), jerseyMat);
    chest.position.y = 0.28;
    chest.scale.set(1.15, 1, 0.78);
    torso.add(chest);

    // Gold shoulder/chest stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.27), goldMat);
    stripe.position.set(0, 0.34, 0);
    torso.add(stripe);

    // Head + Cricket Helmet + Grille
    const head = new THREE.Group();
    head.position.set(0, 0.66, 0);
    torso.add(head);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), skinMat);
    head.add(skull);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      helmetMat
    );
    helmet.position.y = 0.02;
    head.add(helmet);

    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.12), goldMat);
    peak.position.set(0, 0.05, 0.13);
    peak.rotation.x = 0.2;
    head.add(peak);

    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 14, Math.PI), grilleMat);
    grille.position.set(0, -0.03, 0.09);
    grille.rotation.x = Math.PI * 0.55;
    head.add(grille);

    // Arms + Bat rig (right-hand drive rig)
    const armsRig = new THREE.Group();
    armsRig.position.set(0, 0.44, 0.06);
    torso.add(armsRig);

    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 6, 10), jerseyMat);
    leftArm.position.set(-0.22, -0.14, 0.12);
    leftArm.rotation.set(-0.7, 0, -0.25);
    armsRig.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 6, 10), jerseyMat);
    rightArm.position.set(0.22, -0.14, 0.12);
    rightArm.rotation.set(-0.7, 0, 0.25);
    armsRig.add(rightArm);

    // Gloves
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), padMat);
    glove.position.set(0, -0.26, 0.26);
    armsRig.add(glove);

    // Detailed English Willow Cricket Bat
    const batPivot = new THREE.Group();
    batPivot.position.set(0, -0.26, 0.26);
    armsRig.add(batPivot);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.28, 10), gripMat);
    handle.position.y = -0.12;
    batPivot.add(handle);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.58, 0.042), willowMat);
    blade.position.y = -0.54;
    batPivot.add(blade);

    const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.16, 0.046), goldMat);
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

  window.initLanding3D = function initLanding3D() {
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x051c13);
    scene.fog = new THREE.FogExp2(0x051c13, 0.013);

    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 140);

    // Stadium Lighting
    const hemi = new THREE.HemisphereLight(0xdff7ea, 0x082e1e, 1.05);
    scene.add(hemi);

    const floodA = new THREE.DirectionalLight(0xfff7e6, 1.65);
    floodA.position.set(14, 24, -12);
    scene.add(floodA);

    const floodB = new THREE.DirectionalLight(0xa7f3d0, 0.65);
    floodB.position.set(-18, 16, 18);
    scene.add(floodB);

    // Outfield Grass
    const grassTex = createGrassTexture(THREE);
    const outfield = new THREE.Mesh(
      new THREE.CircleGeometry(46, 64),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.88 })
    );
    outfield.rotation.x = -Math.PI / 2;
    scene.add(outfield);

    // 30-yard circle line
    const innerCircle = new THREE.Mesh(
      new THREE.RingGeometry(18.8, 19.0, 64),
      new THREE.MeshBasicMaterial({ color: 0xe2f5ea, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    innerCircle.rotation.x = -Math.PI / 2;
    innerCircle.position.y = 0.012;
    scene.add(innerCircle);

    // Boundary Rope (at radius 38)
    const boundaryRope = new THREE.Mesh(
      new THREE.TorusGeometry(38, 0.22, 10, 96),
      new THREE.MeshStandardMaterial({ color: 0xffc928, roughness: 0.4, emissive: 0x3a2a00 })
    );
    boundaryRope.rotation.x = Math.PI / 2;
    boundaryRope.position.y = 0.18;
    scene.add(boundaryRope);

    // Stadium Perimeter Stand Ring + 4 Floodlight Towers
    const standRing = new THREE.Mesh(
      new THREE.CylinderGeometry(44, 42, 3.2, 64, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x072d1f, side: THREE.DoubleSide, roughness: 0.9 })
    );
    standRing.position.y = 1.6;
    scene.add(standRing);

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x133829, roughness: 0.7 });
    const lightPanelMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
    [
      [-32, -32],
      [32, -32],
      [-34, 28],
      [34, 28],
    ].forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 22, 8), towerMat);
      pole.position.set(tx, 11, tz);
      scene.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 0.4), lightPanelMat);
      head.position.set(tx, 22, tz);
      head.lookAt(0, 0, 0);
      scene.add(head);
    });

    // 22-Yard Pitch Strip
    const pitchTex = createPitchTexture(THREE);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(3.05, 22.4),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.92 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.y = 0.015;
    scene.add(pitch);

    // Stumps at Bowler & Striker ends
    const bowlerStumps = buildStumps(THREE);
    bowlerStumps.position.set(0, 0, -10.0);
    scene.add(bowlerStumps);

    const strikerStumps = buildStumps(THREE);
    strikerStumps.position.set(0, 0, 10.0);
    scene.add(strikerStumps);

    // 3D Articulated Batsman
    const batsman = buildBatsman(THREE);
    batsman.root.position.set(-0.42, 0, 8.95);
    batsman.root.rotation.y = Math.PI * 0.62; // Side-on stance facing bowler (-Z)
    scene.add(batsman.root);

    // 3D Leather Cricket Ball
    const ballTex = createBallTexture(THREE);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 20, 20),
      new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.32, metalness: 0.08 })
    );
    scene.add(ball);

    // Subtle ground shadow under ball
    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.15, 16),
      new THREE.MeshBasicMaterial({ color: 0x02120b, transparent: true, opacity: 0.45 })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.022;
    scene.add(ballShadow);

    // Impact shockwave ring (at bat-on-ball & boundary hit)
    const impactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.32, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffc928,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    scene.add(impactRing);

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
        // Bowled from bowler's hand down the pitch to good length
        const t = p / 0.24;
        out.x = lerp(0.28, -0.04, t);
        out.z = lerp(-9.4, 4.2, t);
        out.y = lerp(2.05, 0.12, t * t);
      } else if (p <= 0.41) {
        // Rises off the pitch into the sweet spot at striker's crease
        const t = (p - 0.24) / 0.17;
        out.x = lerp(-0.04, -0.08, t);
        out.z = lerp(4.2, 8.32, t);
        out.y = 0.12 + Math.sin(t * Math.PI * 0.52) * 0.62;
      } else {
        // Struck for a crisp cover-drive to the boundary rope (r = 38)
        const t = clamp01((p - 0.41) / 0.53);
        const easeOut = 1 - Math.pow(1 - t, 1.45);
        out.x = lerp(-0.08, -23.6, easeOut);
        out.z = lerp(8.32, -29.8, easeOut);
        // Realistic outfield bounces before racing along the grass
        if (t < 0.32) {
          const b = t / 0.32;
          out.y = Math.max(0.11, 0.72 * (1 - b * b));
        } else if (t < 0.62) {
          const b = (t - 0.32) / 0.3;
          out.y = 0.11 + Math.sin(b * Math.PI) * 0.24;
        } else {
          out.y = 0.11;
        }
      }
      return out;
    }

    function updatePose(p) {
      // Batsman choreography: ready -> backlift -> cover drive -> follow-through
      const backlift = smoothstep(0.05, 0.35, p);
      const swing = smoothstep(0.36, 0.46, p);
      const follow = smoothstep(0.46, 0.62, p);

      // Front foot stride forward toward the ball
      const stride = smoothstep(0.18, 0.42, p);
      batsman.pelvis.position.y = lerp(0.94, 0.85, stride);
      batsman.leftLeg.hip.rotation.z = lerp(0.08, 0.44, stride);
      batsman.leftLeg.knee.rotation.z = lerp(-0.1, -0.48, stride);
      batsman.rightLeg.hip.rotation.z = lerp(-0.08, -0.3, stride);

      // Torso coil & whip through the drive
      batsman.torso.rotation.y = lerp(0.1, -0.25, backlift) + lerp(0, 0.85, swing);
      batsman.torso.rotation.z = lerp(-0.06, -0.24, swing);

      // Bat swing arc (up into backlift -> crisp through cover drive -> high follow-through)
      const armPitch = lerp(-0.15, -0.85, backlift) + lerp(0, 1.55, swing) + lerp(0, 0.35, follow);
      batsman.armsRig.rotation.x = armPitch;
      batsman.armsRig.rotation.y = lerp(0.15, -0.35, backlift) + lerp(0, 0.75, swing);
      batsman.batPivot.rotation.x = lerp(0.35, -0.7, backlift) + lerp(0, 1.65, swing);
    }

    function renderProgress(rawP) {
      const p = clamp01(rawP);
      getBallPosition(p, ballPos);
      ball.position.copy(ballPos);

      // Spin the leather ball fast along its travel
      ball.rotation.x = p * 42;
      ball.rotation.z = p * 18;

      ballShadow.position.x = ballPos.x;
      ballShadow.position.z = ballPos.z;
      const shadowScale = Math.max(0.45, 1.15 - ballPos.y * 0.25);
      ballShadow.scale.setScalar(shadowScale);

      updatePose(p);

      // Impact ring at sweet-spot hit (p ~ 0.41..0.49) or boundary crash (p ~ 0.93..1.0)
      if (p >= 0.405 && p <= 0.495) {
        const k = (p - 0.405) / 0.09;
        impactRing.position.set(-0.08, 0.72, 8.32);
        impactRing.lookAt(camera.position);
        impactRing.scale.setScalar(1 + k * 4.5);
        impactRing.material.opacity = (1 - k) * 0.9;
      } else if (p >= 0.93) {
        const k = (p - 0.93) / 0.07;
        impactRing.position.set(-23.6, 0.25, -29.8);
        impactRing.lookAt(camera.position);
        impactRing.scale.setScalar(1.5 + k * 6.5);
        impactRing.material.opacity = (1 - k) * 0.95;
      } else {
        impactRing.material.opacity = 0;
      }

      // Dynamic Camera:
      // 0.00 -> 0.41: Track delivery down the pitch toward the batsman
      // 0.41 -> 0.52: Whip smoothly into Ball POV
      // 0.52 -> 1.00: Ride behind the ball racing to the boundary rope!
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
        // Direction from striker crease (-0.08, 8.32) to boundary (-23.6, -29.8)
        const dirX = -0.525;
        const dirZ = -0.851;
        const povBlend = smoothstep(0.41, 0.52, p);

        const povCamX = ballPos.x - dirX * 2.4;
        const povCamZ = ballPos.z - dirZ * 2.4;
        const povCamY = Math.max(0.42, ballPos.y + 0.48);

        const hitCamX = 1.65;
        const hitCamY = 1.45;
        const hitCamZ = 4.2;

        camPos.set(
          lerp(hitCamX, povCamX, povBlend),
          lerp(hitCamY, povCamY, povBlend),
          lerp(hitCamZ, povCamZ, povBlend)
        );
        camTarget.set(
          lerp(-0.2, ballPos.x + dirX * 8.5, povBlend),
          lerp(0.75, 0.25, povBlend),
          lerp(8.3, ballPos.z + dirZ * 8.5, povBlend)
        );
        camera.fov = lerp(52, 65, povBlend);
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

    renderProgress(0);
    return { renderProgress };
  };
})();
