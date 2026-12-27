// Sutra — Original Layered SVG Mascot & Site-Wide Helper (Option 1: Classic Captain)
(function () {
  const STORAGE_HIDE_KEY = "gpl_sutra_hidden";
  const STORAGE_TIP_DISMISSED_KEY = "gpl_sutra_tip_dismissed";

  const CONTEXT_TIPS = {
    start: "Tap any mode to chase a target — or try the 94 × 97 ball!",
    game: "Pick your shot tier to start the next delivery.",
    summary: "Check your Coach insights above, or jump straight back in!",
  };

  function buildPoseParts(pose) {
    // Sneakers (shared base, lifted slightly on celebrate)
    const bounceLift = pose === "celebrating" ? -6 : 0;
    const legs = `
      <g class="sutra-legs" transform="translate(0, ${bounceLift})">
        <path d="M90 178 C86 196, 84 206, 85 214" fill="none" stroke="#17211B" stroke-width="8" stroke-linecap="round"/>
        <path d="M90 178 C86 196, 84 206, 85 214" fill="none" stroke="#B5241F" stroke-width="4" stroke-linecap="round"/>
        <g transform="translate(56, 206)">
          <path d="M4 22 C4 10, 14 4, 28 6 L38 14 C40 18, 39 24, 34 24 L8 24 C5 24, 4 23, 4 22 Z" fill="#D7352F" stroke="#17211B" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M4 19 L38 19 C38 22, 36 24, 33 24 L8 24 C5 24, 4 22, 4 19 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="2.6"/>
          <path d="M4 22 C3 14, 10 10, 16 14 L14 19 L4 19 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="2.4"/>
          <path d="M21 9 L26 7 M24 12 L29 10" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <path d="M130 178 C134 196, 136 206, 135 214" fill="none" stroke="#17211B" stroke-width="8" stroke-linecap="round"/>
        <path d="M130 178 C134 196, 136 206, 135 214" fill="none" stroke="#B5241F" stroke-width="4" stroke-linecap="round"/>
        <g transform="translate(122, 206)">
          <path d="M36 22 C36 10, 26 4, 12 6 L2 14 C0 18, 1 24, 6 24 L32 24 C35 24, 36 23, 36 22 Z" fill="#D7352F" stroke="#17211B" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M36 19 L2 19 C2 22, 4 24, 7 24 L32 24 C35 24, 36 22, 36 19 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="2.6"/>
          <path d="M36 22 C37 14, 30 10, 24 14 L26 19 L36 19 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="2.4"/>
          <path d="M19 9 L14 7 M16 12 L11 10" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
        </g>
      </g>`;

    // Arms & White Gloves per pose
    let arms = "";
    if (pose === "waving") {
      arms = `
        <g class="sutra-arms">
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M44 150 C38 148, 34 154, 38 161 C41 166, 51 168, 56 163 C60 159, 59 151, 52 149 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          <path d="M168 122 C184 114, 192 98, 188 86" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M168 122 C184 114, 192 98, 188 86" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(172, 58)">
            <path d="M6 26 C4 20, 2 14, 5 10 C8 7, 11 12, 11 16 C11 9, 14 2, 18 2 C21 2, 22 9, 21 15 C23 9, 27 5, 30 7 C32 9, 30 17, 27 21 C29 19, 33 20, 32 24 C30 30, 23 34, 15 33 C10 33, 7 30, 6 26 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          </g>
        </g>`;
    } else if (pose === "pointing") {
      arms = `
        <g class="sutra-arms">
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M44 150 C38 148, 34 154, 38 161 C41 166, 51 168, 56 163 C60 159, 59 151, 52 149 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          <path d="M168 122 C184 114, 190 98, 186 86" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M168 122 C184 114, 190 98, 186 86" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <g transform="translate(169, 53)">
            <path d="M12 34 C8 34, 5 30, 6 24 C4 20, 8 15, 13 17 L13 5 C13 2, 19 2, 19 5 L19 18 C22 17, 25 19, 25 22 C28 21, 30 24, 29 27 C28 31, 22 34, 12 34 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          </g>
        </g>`;
    } else if (pose === "thinking") {
      arms = `
        <g class="sutra-arms">
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M44 150 C38 148, 34 154, 38 161 C41 166, 51 168, 56 163 C60 159, 59 151, 52 149 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          <path d="M166 130 C162 152, 144 156, 126 146" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M166 130 C162 152, 144 156, 126 146" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="122" cy="144" r="9.5" fill="#FFFFFF" stroke="#17211B" stroke-width="3"/>
        </g>`;
    } else if (pose === "celebrating") {
      arms = `
        <g class="sutra-arms">
          <path d="M54 114 C36 98, 32 80, 40 66" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M54 114 C36 98, 32 80, 40 66" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="40" cy="62" r="10.5" fill="#FFFFFF" stroke="#17211B" stroke-width="3"/>
          <path d="M166 114 C184 98, 188 80, 180 66" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M166 114 C184 98, 188 80, 180 66" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="180" cy="62" r="10.5" fill="#FFFFFF" stroke="#17211B" stroke-width="3"/>
        </g>`;
    } else if (pose === "oops") {
      arms = `
        <g class="sutra-arms">
          <path d="M54 128 C44 142, 66 150, 88 144" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M54 128 C44 142, 66 150, 88 144" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="92" cy="143" r="9.5" fill="#FFFFFF" stroke="#17211B" stroke-width="3"/>
          <path d="M166 128 C176 142, 154 150, 132 144" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M166 128 C176 142, 154 150, 132 144" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="128" cy="143" r="9.5" fill="#FFFFFF" stroke="#17211B" stroke-width="3"/>
        </g>`;
    } else {
      // idle & sleeping
      arms = `
        <g class="sutra-arms">
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M56 124 C40 132, 38 148, 52 156" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M44 150 C38 148, 34 154, 38 161 C41 166, 51 168, 56 163 C60 159, 59 151, 52 149 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          <path d="M164 124 C180 132, 182 148, 168 156" fill="none" stroke="#17211B" stroke-width="9" stroke-linecap="round"/>
          <path d="M164 124 C180 132, 182 148, 168 156" fill="none" stroke="#D7352F" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M176 150 C182 148, 186 154, 182 161 C179 166, 169 168, 164 163 C160 159, 161 151, 168 149 Z" fill="#FFFFFF" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
        </g>`;
    }

    // Face expressions (eyes, brows, mouth, accents)
    let face = "";
    let extras = "";
    if (pose === "celebrating") {
      face = `
        <path d="M74 116 C80 104, 94 104, 100 116" fill="none" stroke="#17211B" stroke-width="4" stroke-linecap="round"/>
        <path d="M120 116 C126 104, 140 104, 146 116" fill="none" stroke="#17211B" stroke-width="4" stroke-linecap="round"/>
        <path d="M90 136 C100 154, 120 154, 130 136 Z" fill="#63110E" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
        <path d="M100 146 C106 141, 114 141, 120 146 C115 150, 105 150, 100 146 Z" fill="#FB7185"/>`;
      extras = `
        <path d="M36 40 L42 30 M26 48 L16 46 M184 40 L178 30 M194 48 L204 46" stroke="#FFC928" stroke-width="3.5" stroke-linecap="round"/>`;
    } else if (pose === "sleeping") {
      face = `
        <path d="M75 116 C81 123, 93 123, 99 116" fill="none" stroke="#17211B" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M121 116 C127 123, 139 123, 145 116" fill="none" stroke="#17211B" stroke-width="3.6" stroke-linecap="round"/>
        <circle cx="110" cy="142" r="4.5" fill="#63110E" stroke="#17211B" stroke-width="2.4"/>`;
      extras = `
        <text x="166" y="46" fill="#17211B" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="22">Z</text>
        <text x="180" y="34" fill="#FFC928" stroke="#17211B" stroke-width="1" font-family="Barlow Condensed, sans-serif" font-weight="700" font-size="16">z</text>`;
    } else if (pose === "oops") {
      face = `
        <g class="sutra-eyes">
          <ellipse cx="87" cy="113" rx="14" ry="17" fill="#FFFFFF" stroke="#17211B" stroke-width="3.2"/>
          <circle cx="88" cy="114" r="4.8" fill="#17211B"/>
          <ellipse cx="133" cy="113" rx="14" ry="17" fill="#FFFFFF" stroke="#17211B" stroke-width="3.2"/>
          <circle cx="132" cy="114" r="4.8" fill="#17211B"/>
        </g>
        <path d="M74 91 L96 95 M146 91 L124 95" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>
        <path d="M98 142 Q104 137 110 142 Q116 147 122 142" fill="none" stroke="#17211B" stroke-width="3" stroke-linecap="round"/>`;
      extras = `
        <path d="M164 96 C168 104, 168 111, 164 113 C160 111, 160 104, 164 96 Z" fill="#38BDF8" stroke="#17211B" stroke-width="2"/>`;
    } else {
      const pupilDx = pose === "thinking" ? 3 : 0;
      const pupilDy = pose === "thinking" ? -3 : 0;
      const mouth =
        pose === "thinking"
          ? `<path d="M98 140 Q108 137 118 141" fill="none" stroke="#17211B" stroke-width="3.2" stroke-linecap="round"/>`
          : `<path d="M93 138 C102 152, 118 152, 127 138 Z" fill="#63110E" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
             <path d="M101 146 C106 142, 114 142, 119 146 C115 149, 105 149, 101 146 Z" fill="#FB7185"/>`;
      face = `
        <g class="sutra-eyes">
          <g class="sutra-eye-l">
            <ellipse cx="87" cy="113" rx="14" ry="17" fill="#FFFFFF" stroke="#17211B" stroke-width="3.2"/>
            <ellipse cx="${90 + pupilDx}" cy="${114 + pupilDy}" rx="7.5" ry="10" fill="#17211B"/>
            <circle cx="${87 + pupilDx}" cy="${109 + pupilDy}" r="3.4" fill="#FFFFFF"/>
            <circle cx="${93 + pupilDx}" cy="${118 + pupilDy}" r="1.6" fill="#FFFFFF"/>
          </g>
          <g class="sutra-eye-r">
            <ellipse cx="133" cy="113" rx="14" ry="17" fill="#FFFFFF" stroke="#17211B" stroke-width="3.2"/>
            <ellipse cx="${130 + pupilDx}" cy="${114 + pupilDy}" rx="7.5" ry="10" fill="#17211B"/>
            <circle cx="${127 + pupilDx}" cy="${109 + pupilDy}" r="3.4" fill="#FFFFFF"/>
            <circle cx="${133 + pupilDx}" cy="${118 + pupilDy}" r="1.6" fill="#FFFFFF"/>
          </g>
        </g>
        <path d="M74 93 C80 88, 92 89, 97 93" fill="none" stroke="#17211B" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M123 93 C128 89, 140 88, 146 93" fill="none" stroke="#17211B" stroke-width="3.2" stroke-linecap="round"/>
        ${mouth}`;
    }

    const bodyShift = pose === "celebrating" ? -6 : 0;
    return `
      <svg class="sutra-svg" viewBox="0 0 220 250" aria-hidden="true" focusable="false">
        <ellipse cx="110" cy="234" rx="${pose === "celebrating" ? 42 : 52}" ry="9" fill="#17211B" opacity="0.16"/>
        ${legs}
        <g class="sutra-body" transform="translate(0, ${bodyShift})">
          ${arms}
          <circle cx="110" cy="118" r="64" fill="#D7352F" stroke="#17211B" stroke-width="3.8"/>
          <path d="M58 152 C74 176, 118 186, 152 164 C168 152, 174 130, 172 106 C174 142, 146 172, 108 174 C84 175, 68 165, 58 152 Z" fill="#B5241F"/>
          <path d="M68 82 C78 66, 102 60, 122 64 C104 66, 84 74, 72 88 Z" fill="#EB5A54" opacity="0.75"/>
          <path d="M110 56 C103 82, 103 154, 110 180" fill="none" stroke="#8F1A16" stroke-width="7" stroke-linecap="round" opacity="0.45"/>
          <path d="M107 60 L102 64 M113 60 L118 64 M106 72 L101 76 M114 72 L119 76 M106 154 L101 158 M114 154 L119 158 M107 166 L102 170 M113 166 L118 170 M108 175 L103 179 M112 175 L117 179" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>
          <path d="M167 74 C184 66, 196 74, 190 84 C183 84, 176 81, 168 81 Z" fill="#FFC928" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          <path d="M167 80 C182 82, 192 92, 184 99 C177 95, 172 89, 166 85 Z" fill="#E5AE15" stroke="#17211B" stroke-width="3" stroke-linejoin="round"/>
          <path d="M48 92 C68 72, 152 72, 172 92 C173 84, 169 75, 163 69 C142 54, 78 54, 57 69 C51 75, 47 84, 48 92 Z" fill="#FFC928" stroke="#17211B" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M55 77 C86 64, 134 64, 165 77" fill="none" stroke="#FFE066" stroke-width="3" stroke-linecap="round"/>
          <circle cx="169" cy="80" r="6" fill="#FFC928" stroke="#17211B" stroke-width="3"/>
          <ellipse cx="67" cy="129" rx="7" ry="4" fill="#F472B6" opacity="0.4"/>
          <ellipse cx="153" cy="129" rx="7" ry="4" fill="#F472B6" opacity="0.4"/>
          ${face}
        </g>
        ${extras}
      </svg>`;
  }

  function renderInto(el, pose) {
    if (!el) return;
    el.innerHTML = buildPoseParts(pose || "idle");
  }

  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_e) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (_e) {}
  }

  function initSutraHelper() {
    // Hydrate inline Sutra avatars (Tricks modal + result shortcut card + landing CTA)
    renderInto(document.getElementById("sutra-home-icon"), "waving");
    renderInto(document.getElementById("sutra-result-avatar"), "pointing");
    renderInto(document.getElementById("sutra-tricks-avatar"), "thinking");
    renderInto(document.getElementById("sutra-tour-avatar"), "pointing");

    const root = document.getElementById("sutra-helper");
    const avatarBox = document.getElementById("sutra-helper-avatar");
    const toggleBtn = document.getElementById("sutra-toggle-btn");
    const menu = document.getElementById("sutra-menu");
    const tipWrap = document.getElementById("sutra-tip-bubble");
    const tipText = document.getElementById("sutra-tip-text");
    const tipClose = document.getElementById("sutra-tip-close");
    if (!root || !avatarBox || !toggleBtn || !menu) return;

    let currentPose = "idle";
    let currentScreen = "start";
    let ballActive = false;
    let menuOpen = false;
    let reactTimer = 0;

    function setPose(pose) {
      currentPose = pose;
      root.dataset.pose = pose;
      renderInto(avatarBox, pose);
    }

    function applyHiddenState() {
      const hidden = safeGet(STORAGE_HIDE_KEY) === "1";
      root.classList.toggle("hidden", hidden);
      document.getElementById("sutra-restore-item")?.classList.toggle("hidden", !hidden);
      document.getElementById("tricks-restore-sutra-btn")?.classList.toggle("hidden", !hidden);
      const profileToggle = document.getElementById("profile-sutra-toggle");
      if (profileToggle) profileToggle.checked = !hidden;
    }

    function showTip(text, force) {
      if (!tipWrap || !tipText || !text) return;
      if (ballActive) {
        tipWrap.classList.add("hidden");
        return;
      }
      if (!force && safeGet(`${STORAGE_TIP_DISMISSED_KEY}_${currentScreen}`) === "1") {
        tipWrap.classList.add("hidden");
        return;
      }
      tipText.textContent = text;
      tipWrap.classList.remove("hidden");
    }

    function hideTip() {
      tipWrap?.classList.add("hidden");
    }

    function setMenuOpen(open) {
      menuOpen = open;
      menu.classList.toggle("hidden", !open);
      toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        hideTip();
        setPose("pointing");
        const first = menu.querySelector("button");
        if (first) first.focus();
      } else {
        setPose(ballActive ? "sleeping" : "idle");
      }
    }

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setMenuOpen(!menuOpen);
    });

    tipClose?.addEventListener("click", (e) => {
      e.stopPropagation();
      safeSet(`${STORAGE_TIP_DISMISSED_KEY}_${currentScreen}`, "1");
      hideTip();
    });

    document.addEventListener("click", (e) => {
      if (menuOpen && !root.contains(e.target)) {
        setMenuOpen(false);
      }
    });

    menu.addEventListener("keydown", (e) => {
      const items = Array.from(menu.querySelectorAll("button"));
      const idx = items.indexOf(document.activeElement);
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleBtn.focus();
      } else if (e.key === "ArrowDown" && items.length) {
        e.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (e.key === "ArrowUp" && items.length) {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      }
    });

    menu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sutra-action]");
      if (!btn) return;
      const action = btn.dataset.sutraAction;
      setMenuOpen(false);
      if (action !== "hide" && typeof window.gplCloseOverlays === "function") {
        window.gplCloseOverlays();
      }

      if (action === "play") {
        const modes = document.getElementById("landing-modes-section");
        if (!document.getElementById("start-screen")?.classList.contains("hidden") && modes) {
          modes.scrollIntoView({ behavior: "smooth" });
        } else {
          document.getElementById("brand-home-btn")?.click();
          setTimeout(() => document.getElementById("landing-modes-section")?.scrollIntoView({ behavior: "smooth" }), 80);
        }
      } else if (action === "tricks") {
        document.getElementById("how-to-btn")?.click();
      } else if (action === "howto") {
        if (typeof window.startPlatformTour === "function") {
          window.startPlatformTour();
        } else {
          document.getElementById("how-to-btn")?.click();
        }
      } else if (action === "leaderboard") {
        document.getElementById("leaderboard-btn")?.click();
      } else if (action === "profile") {
        const userMenuBtn = document.getElementById("menu-profile-btn");
        const authBtn = document.getElementById("auth-btn");
        const profileModal = document.getElementById("profile-modal");
        if (profileModal && window.gplBackend?.getCurrentUser?.()) {
          userMenuBtn?.click();
        } else {
          authBtn?.click();
        }
      } else if (action === "hide") {
        safeSet(STORAGE_HIDE_KEY, "1");
        applyHiddenState();
      }
    });

    document.getElementById("sutra-restore-item")?.addEventListener("click", () => {
      safeSet(STORAGE_HIDE_KEY, "0");
      applyHiddenState();
      setPose("waving");
    });

    document.getElementById("tricks-restore-sutra-btn")?.addEventListener("click", () => {
      safeSet(STORAGE_HIDE_KEY, "0");
      applyHiddenState();
      setPose("waving");
    });

    document.getElementById("profile-sutra-toggle")?.addEventListener("change", (e) => {
      safeSet(STORAGE_HIDE_KEY, e.target.checked ? "0" : "1");
      applyHiddenState();
      if (e.target.checked) setPose("waving");
    });

    setPose("waving");
    applyHiddenState();
    showTip(CONTEXT_TIPS.start, false);

    window.gplSutra = {
      renderInto,
      onScreenChange(screen) {
        currentScreen = screen || "start";
        ballActive = false;
        root.classList.remove("is-ball-active");
        if (menuOpen) setMenuOpen(false);
        setPose(screen === "summary" ? "celebrating" : screen === "start" ? "waving" : "idle");
        showTip(CONTEXT_TIPS[currentScreen] || "", false);
      },
      onBallPhase(active) {
        ballActive = !!active;
        root.classList.toggle("is-ball-active", ballActive);
        if (ballActive) {
          if (menuOpen) setMenuOpen(false);
          hideTip();
          setPose("sleeping");
        } else {
          setPose("idle");
        }
      },
      onShotOutcome(outcome, runs) {
        if (reactTimer) clearTimeout(reactTimer);
        if (outcome === "four" || outcome === "six") {
          setPose("celebrating");
          showTip(runs === 6 ? "MAXIMUM! +6!" : "CRACKING FOUR! +4!", true);
        } else if (outcome === "out") {
          setPose("oops");
          showTip("Tough ball! Check the shortcut above.", true);
        } else {
          setPose("idle");
        }
        reactTimer = setTimeout(() => {
          if (!ballActive) {
            setPose("idle");
            hideTip();
          }
        }, 2800);
      },
      onTricksFeedback(state) {
        const avatar = document.getElementById("sutra-tricks-avatar");
        if (!avatar) return;
        renderInto(avatar, state === "celebrate" ? "celebrating" : state === "oops" ? "oops" : "thinking");
      },
    };
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initSutraHelper, { once: true });
    } else {
      initSutraHelper();
    }
  }
})();
