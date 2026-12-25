(function () {
  "use strict";

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let isPaused = prefersReduced;
  let currentTheme = "crimson";
  let palette = { t: "#0a0a0a", f: "#ffffff", accent: "#df1e2e", onAccent: "#ffffff" };

  function syncPalette() {
    const cs = getComputedStyle(document.documentElement);
    palette.t = cs.getPropertyValue("--t").trim() || "#0a0a0a";
    palette.f = cs.getPropertyValue("--f").trim() || "#ffffff";
    palette.accent = cs.getPropertyValue("--accent").trim() || "#df1e2e";
    palette.onAccent = cs.getPropertyValue("--on-accent").trim() || "#ffffff";
  }

  /* --------------------------------------------------------------------------
     1. LAUNCH CONFIG GATE
     -------------------------------------------------------------------------- */
  const cfg = window.CONVIVAL_CONFIG || {};
  const statusText = document.getElementById("hero-status-text");
  const heroVenueLine = document.getElementById("hero-venue-line");
  const footerVenue = document.getElementById("footer-venue");
  const regChip = document.getElementById("hero-reg-chip");

  if (cfg.venue) {
    const regionUpper = (cfg.region || "DELHI NCR").toUpperCase();
    const venueUpper = cfg.venue.toUpperCase();
    if (statusText) statusText.textContent = `${regionUpper} · ${venueUpper}`;
    if (heroVenueLine) heroVenueLine.textContent = `VENUE: ${venueUpper}`;
    if (footerVenue) footerVenue.textContent = `${venueUpper} · ${regionUpper}`;
  }
  if (cfg.status === "open" && regChip) {
    regChip.textContent = "REGISTRATION OPEN";
  } else if (cfg.status === "waitlist" && regChip) {
    regChip.textContent = "WAITLIST OPEN";
  }

  const socialLink = document.getElementById("praxis-social-link");
  if (cfg.praxisSocialUrl && socialLink) {
    socialLink.href = cfg.praxisSocialUrl;
    if (cfg.praxisSocialHandle) {
      socialLink.textContent = cfg.praxisSocialHandle;
    }
  }

  document.querySelectorAll("[data-reg-link]").forEach((el) => {
    const kind = el.getAttribute("data-reg-link");
    const url =
      kind === "exhibitor"
        ? cfg.exhibitorRegistrationUrl || cfg.registrationUrl
        : kind === "visitor"
        ? cfg.visitorRegistrationUrl || cfg.registrationUrl
        : cfg.registrationUrl;
    if (url) el.href = url;
  });

  /* --------------------------------------------------------------------------
     2. KINETIC SCRAMBLE & POLARITY SWITCHER
     -------------------------------------------------------------------------- */
  const SCRAMBLE_CHARS = "+-01><#/";

  function scrambleText(el) {
    if (prefersReduced) return;
    if (!el.dataset.origText) {
      el.dataset.origText = el.textContent;
    }
    const target = el.dataset.origText;
    let frame = 0;
    const totalFrames = 14;
    if (el._scrambleTimer) clearInterval(el._scrambleTimer);

    el._scrambleTimer = setInterval(() => {
      frame += 1;
      const revealCount = Math.floor((frame / totalFrames) * target.length);
      let out = "";
      for (let i = 0; i < target.length; i++) {
        const ch = target[i];
        if (ch === " " || i < revealCount) {
          out += ch;
        } else {
          out +=
            SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }
      }
      el.textContent = out;
      if (frame >= totalFrames) {
        clearInterval(el._scrambleTimer);
        el.textContent = target;
      }
    }, 24);
  }

  const themeBtns = Array.from(document.querySelectorAll("[data-set-theme]"));
  themeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-set-theme");
      if (!next || next === currentTheme) return;
      currentTheme = next;
      document.documentElement.setAttribute("data-theme", next);
      themeBtns.forEach((b) =>
        b.setAttribute("aria-pressed", b === btn ? "true" : "false")
      );
      syncPalette();
      document.querySelectorAll("[data-scramble]").forEach(scrambleText);
    });
  });

  const pauseBtn = document.getElementById("hud-pause");
  if (pauseBtn) {
    pauseBtn.setAttribute("aria-pressed", isPaused ? "true" : "false");
    pauseBtn.querySelector(".hud__btn-label").textContent = isPaused
      ? "RESUME"
      : "PAUSE";
    pauseBtn.addEventListener("click", () => {
      isPaused = !isPaused;
      pauseBtn.setAttribute("aria-pressed", isPaused ? "true" : "false");
      pauseBtn.querySelector(".hud__btn-label").textContent = isPaused
        ? "RESUME"
        : "PAUSE";
    });
  }

  syncPalette();

  /* --------------------------------------------------------------------------
     3. RIGHT-EDGE BIT PROGRESS INDICATOR
     -------------------------------------------------------------------------- */
  const bitCells = Array.from(document.querySelectorAll(".bits__cell"));
  const bitPct = document.getElementById("bits-pct");

  function updateScrollBits() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const pct = Math.round(ratio * 100);
    const activeCount = Math.round(ratio * bitCells.length);

    bitCells.forEach((cell, idx) => {
      cell.classList.toggle("is-on", idx < activeCount);
    });
    if (bitPct) {
      bitPct.textContent = String(pct).padStart(3, "0");
    }
  }

  window.addEventListener("scroll", updateScrollBits, { passive: true });
  updateScrollBits();

  /* --------------------------------------------------------------------------
     4. HERO PIXEL / GLYPH SIGNAL FIELD
     -------------------------------------------------------------------------- */
  const heroCanvas = document.getElementById("hero-canvas");
  const heroCtx = heroCanvas ? heroCanvas.getContext("2d") : null;
  const heroGlyphs = ["+", "-", "0", "1", ">", "<", "┼", "┬"];
  const ripples = [];
  let heroMouse = { x: -9999, y: -9999 };

  function resizeCanvas(canvas, ctx) {
    if (!canvas || !ctx) return { w: 0, h: 0 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  if (heroCanvas) {
    heroCanvas.addEventListener("mousemove", (e) => {
      const rect = heroCanvas.getBoundingClientRect();
      heroMouse.x = e.clientX - rect.left;
      heroMouse.y = e.clientY - rect.top;
    });
    heroCanvas.addEventListener("mouseleave", () => {
      heroMouse.x = -9999;
      heroMouse.y = -9999;
    });
    heroCanvas.addEventListener("click", (e) => {
      const rect = heroCanvas.getBoundingClientRect();
      ripples.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        r: 0,
      });
    });
  }

  function drawHero(time) {
    if (!heroCanvas || !heroCtx) return;
    const { w, h } = resizeCanvas(heroCanvas, heroCtx);
    heroCtx.fillStyle = palette.f;
    heroCtx.fillRect(0, 0, w, h);

    const cell = w < 640 ? 28 : 34;
    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    const t = time * 0.0012;

    heroCtx.font = `700 ${Math.floor(cell * 0.44)}px "IBM Plex Mono", monospace`;
    heroCtx.textAlign = "center";
    heroCtx.textBaseline = "middle";

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = c * cell + cell * 0.5;
        const cy = r * cell + cell * 0.5;

        const wave = Math.sin(c * 0.28 + t) * Math.cos(r * 0.28 - t * 0.8);
        const dist = Math.hypot(cx - heroMouse.x, cy - heroMouse.y);

        let energized = wave > 0.44;
        if (dist < 130) energized = !energized;

        for (let i = 0; i < ripples.length; i++) {
          const rp = ripples[i];
          if (Math.abs(Math.hypot(cx - rp.x, cy - rp.y) - rp.r) < 36) {
            energized = true;
          }
        }

        if (energized) {
          heroCtx.fillStyle = palette.accent;
          heroCtx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
          heroCtx.fillStyle = palette.onAccent;
          const gIdx = (c + r + Math.floor(t * 2)) % heroGlyphs.length;
          heroCtx.fillText(heroGlyphs[Math.abs(gIdx)], cx, cy);
        } else {
          heroCtx.fillStyle = palette.t;
          heroCtx.globalAlpha = 0.22;
          const gIdx = (c * 3 + r) % heroGlyphs.length;
          heroCtx.fillText(heroGlyphs[gIdx], cx, cy);
          heroCtx.globalAlpha = 1;
        }
      }
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].r += 8;
      if (ripples[i].r > Math.max(w, h)) ripples.splice(i, 1);
    }
  }

  /* --------------------------------------------------------------------------
     5. 01 FORMAT SECTION (1:1 LIVE STAGE SCHEMATIC)
     -------------------------------------------------------------------------- */
  const stepButtons = Array.from(document.querySelectorAll(".rule__step"));
  const stageVerbChip = document.getElementById("stage-verb-chip");
  const stageCountChip = document.getElementById("stage-count-chip");
  const formatCanvas = document.getElementById("format-canvas");
  const formatCtx = formatCanvas ? formatCanvas.getContext("2d") : null;
  const STEP_LABELS = [
    "01 // OPEN TABLES",
    "02 // FRC SESSION",
    "03 // SPOTLIGHTS",
  ];
  let activeStep = 0;

  function setActiveStep(index) {
    activeStep = index;
    stepButtons.forEach((btn, idx) => {
      const active = idx === index;
      btn.setAttribute("data-active", active ? "true" : "false");
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    if (stageVerbChip) {
      stageVerbChip.textContent = STEP_LABELS[index] || STEP_LABELS[0];
    }
    if (stageCountChip) {
      stageCountChip.textContent = `0${index + 1} / 0${stepButtons.length}`;
    }
  }

  stepButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => setActiveStep(idx));
  });

  if ("IntersectionObserver" in window && stepButtons.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = stepButtons.indexOf(entry.target);
            if (idx !== -1) setActiveStep(idx);
          }
        });
      },
      { rootMargin: "-38% 0px -38% 0px", threshold: 0.1 }
    );
    stepButtons.forEach((b) => observer.observe(b));
  }

  function drawFormatStage(time) {
    if (!formatCanvas || !formatCtx) return;
    const { w, h } = resizeCanvas(formatCanvas, formatCtx);
    formatCtx.fillStyle = palette.f;
    formatCtx.fillRect(0, 0, w, h);

    const t = time * 0.0018;
    const cx = w * 0.5;
    const cy = h * 0.52;

    formatCtx.strokeStyle = palette.t;
    formatCtx.fillStyle = palette.accent;
    formatCtx.lineWidth = 1.5;

    if (activeStep === 0) {
      // 25–35 Open Floor Demo Stations grid
      const cols = 6;
      const rows = 5;
      const gapX = (w - 84) / (cols - 1);
      const gapY = (h - 130) / (rows - 1);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = 42 + c * gapX;
          const y = 76 + r * gapY;
          const active = Math.sin(t * 2.1 - r * 0.7 + c * 0.5) > 0.25;
          if (active) {
            formatCtx.fillStyle = palette.accent;
            formatCtx.fillRect(x - 9, y - 9, 18, 18);
          } else {
            formatCtx.strokeRect(x - 9, y - 9, 18, 18);
          }
        }
      }
    } else if (activeStep === 1) {
      // Training FRC Robotics Chassis & Articulated Arm
      const baseW = Math.min(w, h) * 0.46;
      const baseY = cy + baseW * 0.22;
      const x0 = cx - baseW * 0.5;
      formatCtx.strokeRect(x0, baseY, baseW, 24);
      [0.16, 0.5, 0.84].forEach((pos) => {
        const wx = x0 + baseW * pos;
        formatCtx.beginPath();
        formatCtx.arc(wx, baseY + 32, 16, 0, Math.PI * 2);
        formatCtx.stroke();
        formatCtx.fillStyle = palette.accent;
        formatCtx.beginPath();
        formatCtx.arc(wx, baseY + 32, 5, 0, Math.PI * 2);
        formatCtx.fill();
      });

      const angle1 = -Math.PI * 0.58 + Math.sin(t * 1.4) * 0.25;
      const angle2 = angle1 + 0.85 + Math.cos(t * 1.8) * 0.3;
      const j1x = cx - baseW * 0.1;
      const j1y = baseY;
      const len1 = baseW * 0.48;
      const j2x = j1x + Math.cos(angle1) * len1;
      const j2y = j1y + Math.sin(angle1) * len1;
      const len2 = baseW * 0.36;
      const j3x = j2x + Math.cos(angle2) * len2;
      const j3y = j2y + Math.sin(angle2) * len2;

      formatCtx.lineWidth = 3;
      formatCtx.beginPath();
      formatCtx.moveTo(j1x, j1y);
      formatCtx.lineTo(j2x, j2y);
      formatCtx.lineTo(j3x, j3y);
      formatCtx.stroke();

      formatCtx.fillStyle = palette.accent;
      formatCtx.fillRect(j2x - 6, j2y - 6, 12, 12);
      formatCtx.strokeRect(j3x - 9, j3y - 9, 18, 18);
    } else {
      // 5-Min Spotlight Stage Pulse
      const box = Math.min(w, h) * 0.24;
      for (let i = 0; i < 6; i++) {
        const y = cy - box * 0.7 + i * (box * 0.28);
        formatCtx.beginPath();
        formatCtx.moveTo(24, y);
        formatCtx.lineTo(w - 24, y);
        formatCtx.globalAlpha = 0.25;
        formatCtx.stroke();
        formatCtx.globalAlpha = 1;

        const px = ((t * 140 + i * 70) % (w - 48)) + 24;
        formatCtx.fillStyle = palette.accent;
        formatCtx.fillRect(px - 6, y - 3, 12, 6);
      }
      formatCtx.fillStyle = palette.f;
      formatCtx.fillRect(cx - box / 2, cy - box / 2, box, box);
      formatCtx.strokeRect(cx - box / 2, cy - box / 2, box, box);
      const pulse = (Math.sin(t * 2.5) * 0.5 + 0.5) * 14;
      formatCtx.strokeRect(
        cx - box / 2 - pulse,
        cy - box / 2 - pulse,
        box + pulse * 2,
        box + pulse * 2
      );
      formatCtx.fillStyle = palette.accent;
      formatCtx.fillRect(cx - 12, cy - 12, 24, 24);
    }
  }

  /* --------------------------------------------------------------------------
     6. 03 QUALIFYING CATEGORIES PIXEL BENCH
     -------------------------------------------------------------------------- */
  const benchCanvas = document.getElementById("bench-canvas");
  const benchCtx = benchCanvas ? benchCanvas.getContext("2d") : null;
  const tpTabs = Array.from(document.querySelectorAll(".tp-tab"));
  const tpSpecs = Array.from(document.querySelectorAll(".tp-spec"));
  const benchChip = document.getElementById("bench-tp-chip");
  const densityInput = document.getElementById("ctrl-density");
  const speedInput = document.getElementById("ctrl-speed");
  const outDensity = document.getElementById("out-density");
  const outSpeed = document.getElementById("out-speed");
  const randomBtn = document.getElementById("bench-random");
  const saveBtn = document.getElementById("bench-save");

  let activeTp = "robotics";
  let benchSeed = 1;

  const TP_LABELS = {
    robotics: "TRK_01 // HARDWARE & ROBOTICS",
    embedded: "TRK_02 // EMBEDDED & EDGE AI",
    software: "TRK_03 // SOFTWARE & APPLIED AI",
    climate: "TRK_04 // CLIMATE & ASSISTIVE",
    student: "TRK_05 // WILD EXPERIMENTS",
  };

  function selectTestPoint(key) {
    activeTp = key;
    tpTabs.forEach((btn) => {
      btn.setAttribute(
        "aria-pressed",
        btn.getAttribute("data-tp") === key ? "true" : "false"
      );
    });
    tpSpecs.forEach((spec) => {
      const match = spec.getAttribute("data-tp") === key;
      spec.setAttribute("data-selected", match ? "true" : "false");
      spec.hidden = !match;
    });
    if (benchChip) benchChip.textContent = TP_LABELS[key] || TP_LABELS.robotics;
  }

  tpTabs.forEach((btn) => {
    btn.addEventListener("click", () =>
      selectTestPoint(btn.getAttribute("data-tp"))
    );
  });

  if (densityInput && outDensity) {
    densityInput.addEventListener("input", () => {
      outDensity.textContent = densityInput.value;
    });
  }

  if (speedInput && outSpeed) {
    speedInput.addEventListener("input", () => {
      outSpeed.textContent = speedInput.value;
    });
  }

  if (randomBtn) {
    randomBtn.addEventListener("click", () => {
      const keys = Object.keys(TP_LABELS);
      selectTestPoint(keys[Math.floor(Math.random() * keys.length)]);
      if (densityInput && outDensity) {
        const d = Math.floor(14 + Math.random() * 26);
        densityInput.value = String(d);
        outDensity.textContent = String(d);
      }
      if (speedInput && outSpeed) {
        const s = Math.floor(20 + Math.random() * 75);
        speedInput.value = String(s);
        outSpeed.textContent = String(s);
      }
      benchSeed = Math.floor(Math.random() * 999);
    });
  }

  if (saveBtn && benchCanvas) {
    saveBtn.addEventListener("click", () => {
      const link = document.createElement("a");
      link.download = `convival-2027-${activeTp}.png`;
      link.href = benchCanvas.toDataURL("image/png");
      link.click();
    });
  }

  function drawBench(time) {
    if (!benchCanvas || !benchCtx) return;
    const { w, h } = resizeCanvas(benchCanvas, benchCtx);
    benchCtx.fillStyle = palette.f;
    benchCtx.fillRect(0, 0, w, h);

    const cols = densityInput ? Number(densityInput.value) : 24;
    const speed = speedInput ? Number(speedInput.value) * 0.00004 : 0.002;
    const t = time * speed + benchSeed;
    const cell = w / cols;
    const rows = Math.ceil(h / cell);

    benchCtx.fillStyle = palette.t;
    benchCtx.strokeStyle = palette.t;
    benchCtx.lineWidth = 1.5;

    if (activeTp === "robotics" || activeTp === "student") {
      benchCtx.font = `700 ${Math.max(10, Math.floor(cell * 0.55))}px "IBM Plex Mono", monospace`;
      benchCtx.textAlign = "center";
      benchCtx.textBaseline = "middle";
      const dirs = activeTp === "robotics" ? [">", "v", "<", "^"] : ["+", "-", "0", "1"];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = Math.sin(c * 0.35 + t) + Math.cos(r * 0.35 - t);
          const idx = Math.abs(Math.floor((v + 2) * 1.5)) % 4;
          const x = c * cell + cell * 0.5;
          const y = r * cell + cell * 0.5;
          if (v > 0.65) {
            benchCtx.fillStyle = palette.accent;
            benchCtx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
            benchCtx.fillStyle = palette.onAccent;
            benchCtx.fillText(dirs[idx], x, y);
          } else {
            benchCtx.fillStyle = palette.t;
            benchCtx.fillText(dirs[idx], x, y);
          }
        }
      }
    } else if (activeTp === "embedded") {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cell;
          const y = r * cell;
          const hash = Math.sin(c * 12.9898 + r * 78.233 + benchSeed) * 43758.5453;
          const frac = hash - Math.floor(hash);
          const pulse = Math.sin(t * 2 + c * 0.4 + r * 0.2) > 0.45;
          benchCtx.strokeStyle = pulse ? palette.accent : palette.t;
          benchCtx.globalAlpha = pulse ? 1 : 0.26;
          benchCtx.beginPath();
          if (frac > 0.5) {
            benchCtx.moveTo(x, y + cell * 0.5);
            benchCtx.lineTo(x + cell * 0.5, y + cell * 0.5);
            benchCtx.lineTo(x + cell * 0.5, y + cell);
          } else {
            benchCtx.moveTo(x + cell * 0.5, y);
            benchCtx.lineTo(x + cell * 0.5, y + cell * 0.5);
            benchCtx.lineTo(x + cell, y + cell * 0.5);
          }
          benchCtx.stroke();
          if (pulse && frac > 0.72) {
            benchCtx.fillStyle = palette.accent;
            benchCtx.fillRect(x + cell * 0.5 - 3, y + cell * 0.5 - 3, 6, 6);
          }
        }
      }
      benchCtx.globalAlpha = 1;
    } else {
      // Waveform + binary bar matrix for Software / Climate
      const midY = h * 0.52;
      benchCtx.strokeStyle = palette.accent;
      benchCtx.beginPath();
      for (let x = 0; x <= w; x += 4) {
        const y =
          midY +
          Math.sin(x * 0.025 + t * 2.5) * (h * 0.22) +
          Math.cos(x * 0.07 - t * 1.4) * (h * 0.08);
        if (x === 0) benchCtx.moveTo(x, y);
        else benchCtx.lineTo(x, y);
      }
      benchCtx.lineWidth = 2.5;
      benchCtx.stroke();

      for (let c = 0; c < cols; c++) {
        const high = Math.sin(c * 0.55 + t * 3) > 0;
        const barH = high ? h * 0.14 : h * 0.04;
        benchCtx.fillStyle = high ? palette.accent : palette.t;
        benchCtx.fillRect(c * cell + 2, h - barH - 12, cell - 4, barH);
      }
    }
  }

  /* --------------------------------------------------------------------------
     7. REGISTRATION LINK SYNC (HANDLED VIA CONFIG GATE)
     -------------------------------------------------------------------------- */

  /* --------------------------------------------------------------------------
     8. MAIN ANIMATION LOOP
     -------------------------------------------------------------------------- */
  let lastTime = 0;
  function tick(now) {
    if (!isPaused || lastTime === 0) {
      drawHero(now);
      drawFormatStage(now);
      drawBench(now);
      lastTime = now;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
