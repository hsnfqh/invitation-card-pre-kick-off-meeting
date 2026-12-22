/**
 * Main Interactive Controller for IPNET 1 Town Hall Meeting Invitation
 */
(function () {
  const config = window.INVITATION_CONFIG || {};
  const musicToggleBtn = document.getElementById("music-toggle-btn");
  const musicLabel = musicToggleBtn?.querySelector(".music-status-label");
  const backToTopBtn = document.getElementById("back-to-top-btn");

  function updateMusicUI(playing) {
    if (!musicToggleBtn) return;
    musicToggleBtn.classList.toggle("is-playing", playing);
    if (musicLabel) {
      musicLabel.textContent = playing ? "Music On" : "Music Off";
    }
  }

  const audioController = new window.AmbientAudioController(config.musicUrl, updateMusicUI);

  const openingOverlay = document.getElementById("opening-overlay");
  const envelope = document.getElementById("envelope");
  const openBtn = document.getElementById("open-invitation-btn");
  const waxSealBtn = document.getElementById("wax-seal-btn");
  let isOpened = false;

  // =========================================================
  // 1. ENVELOPE OPENING SEQUENCE
  // =========================================================
  function openInvitation() {
    if (isOpened) return;
    isOpened = true;

    envelope?.classList.add("is-opening");

    // Efek suara "Taraa!" + semburan partikel emas & konfeti
    if (typeof audioController.playOpenFanfare === "function") {
      audioController.playOpenFanfare();
    }
    triggerCelebrationBurst();

    // WAJIB dipanggil langsung (sinkron) di dalam event klik agar tidak diblokir autoplay di HP (iOS/Android)
    audioController.start();
    updateMusicUI(audioController.isPlaying);

    setTimeout(() => {
      openingOverlay?.classList.add("is-hidden");
      document.body.classList.remove("is-locked");
      revealVisibleElements();
    }, 2000);
  }

  openBtn?.addEventListener("click", openInvitation);
  waxSealBtn?.addEventListener("click", openInvitation);

  musicToggleBtn?.addEventListener("click", () => {
    const playing = audioController.toggle();
    updateMusicUI(playing);
  });

  // =========================================================
  // 2. REAL-TIME COUNTDOWN
  // =========================================================
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");
  const targetTimestamp = new Date(config.eventDateISO || "2026-12-28T09:00:00+07:00").getTime();

  function setDigit(el, value) {
    if (!el) return;
    const formatted = String(value).padStart(2, "0");
    if (el.textContent !== formatted) {
      el.textContent = formatted;
      el.classList.add("is-ticking");
      setTimeout(() => el.classList.remove("is-ticking"), 180);
    }
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, targetTimestamp - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    setDigit(cdDays, days);
    setDigit(cdHours, hours);
    setDigit(cdMinutes, minutes);
    setDigit(cdSeconds, seconds);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // =========================================================
  // 3. EVENT DETAILS: GOOGLE MAPS & ADD TO CALENDAR (.ICS)
  // =========================================================
  const gmapsBtn = document.getElementById("gmaps-btn");
  if (gmapsBtn && config.googleMapsUrl) {
    gmapsBtn.href = config.googleMapsUrl;
  }

  const addCalendarBtn = document.getElementById("add-calendar-btn");
  addCalendarBtn?.addEventListener("click", () => {
    const startDate = new Date(targetTimestamp);
    const endDate = new Date(targetTimestamp + 3 * 60 * 60 * 1000);

    const formatICS = (d) =>
      d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//IPNET 1//Town Hall Meeting//ID",
      "BEGIN:VEVENT",
      `DTSTART:${formatICS(startDate)}`,
      `DTEND:${formatICS(endDate)}`,
      `SUMMARY:${config.eventTitle || "Town Hall Meeting — IPNET 1"}`,
      `LOCATION:${config.eventLocation || "Gedung 3P, Lantai 3"}`,
      `DESCRIPTION:${config.eventDescription || ""}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "town-hall-meeting-ipnet1.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  // =========================================================
  // 4. SCROLL REVEAL & STAGGERED FADE ANIMATIONS
  // =========================================================
  const revealEls = document.querySelectorAll(".reveal");
  const fadeCards = document.querySelectorAll(
    ".char-3d-card, .story-chapter, .memory-photo-card, .concept-card, .countdown-card, .detail-item, .palette-card, .details-map-wrap"
  );

  fadeCards.forEach((el, idx) => {
    el.classList.add("scroll-fade");
    el.style.transitionDelay = `${(idx % 4) * 90}ms`;
  });

  function revealVisibleElements() {
    const allAnimated = [...revealEls, ...fadeCards];

    if (!("IntersectionObserver" in window)) {
      allAnimated.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          } else {
            entry.target.classList.remove("is-visible");
          }
        });
      },
      { threshold: 0.1 }
    );

    allAnimated.forEach((el) => observer.observe(el));
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!backToTopBtn) return;
      backToTopBtn.classList.toggle("is-visible", window.scrollY > 420);
    },
    { passive: true }
  );

  backToTopBtn?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // =========================================================
  // 5. SUBTLE 3D PERSPECTIVE TILT ON CARDS & ENVELOPE
  // =========================================================
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const supportsHover = window.matchMedia("(hover: hover)").matches;

  if (!prefersReducedMotion && supportsHover) {
    document.querySelectorAll("[data-tilt='true']").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotateX = (-y * 5).toFixed(2);
        const rotateY = (x * 5).toFixed(2);
        card.style.transform = `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
      });

      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }
  // =========================================================
  // 6. ANIMATED GOLD SPARKLES & "TARAA!" CELEBRATION BURST
  // =========================================================
  const sparkleCanvas = document.getElementById("gold-sparkles");
  const burstParticles = [];

  function triggerCelebrationBurst() {
    if (!sparkleCanvas || prefersReducedMotion) return;
    const rect = envelope?.getBoundingClientRect();
    const originX = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const originY = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    const colors = ["#FFF3C4", "#F3D27A", "#E5B964", "#E11D48", "#10B981", "#3B82F6"];

    for (let i = 0; i < 95; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8.5 + 3.2;
      burstParticles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        w: Math.random() * 7 + 4,
        h: Math.random() * 4 + 3,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        life: 1,
        decay: Math.random() * 0.012 + 0.008,
        color: colors[i % colors.length]
      });
    }
  }

  if (sparkleCanvas && !prefersReducedMotion) {
    const ctx = sparkleCanvas.getContext("2d");
    const particles = [];
    const particleCount = 48;

    function resizeSparkles() {
      sparkleCanvas.width = window.innerWidth;
      sparkleCanvas.height = window.innerHeight;
    }

    resizeSparkles();
    window.addEventListener("resize", resizeSparkles, { passive: true });

    for (let i = 0; i < particleCount; i += 1) {
      particles.push({
        x: Math.random() * sparkleCanvas.width,
        y: Math.random() * sparkleCanvas.height,
        r: Math.random() * 2.2 + 0.8,
        vy: -(Math.random() * 0.45 + 0.15),
        vx: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.7 + 0.25,
        phase: Math.random() * Math.PI * 2
      });
    }

    function animateSparkles() {
      ctx.clearRect(0, 0, sparkleCanvas.width, sparkleCanvas.height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.035;

        if (p.y < -10) {
          p.y = sparkleCanvas.height + 10;
          p.x = Math.random() * sparkleCanvas.width;
        }
        if (p.x < -10) p.x = sparkleCanvas.width + 10;
        if (p.x > sparkleCanvas.width + 10) p.x = -10;

        const twinkle = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 224, 130, ${twinkle.toFixed(3)})`;
        ctx.fill();
      });

      // Render & update celebration burst particles
      for (let i = burstParticles.length - 1; i >= 0; i -= 1) {
        const b = burstParticles[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.18; // gentle gravity
        b.vx *= 0.985;
        b.rot += b.vRot;
        b.life -= b.decay;

        if (b.life <= 0) {
          burstParticles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }

      requestAnimationFrame(animateSparkles);
    }

    animateSparkles();
  }

  // ---------------------------------------------------------
  // 8. LIGHTWEIGHT AMBIENT BLUR BACKDROP FOR MEMORABLE VIDEO
  //    Uses a tiny 96x54 canvas mirrored from the single <video>
  //    so left/right sides show a smooth blurred video backdrop
  //    with zero double-video decoding lag on mobile.
  // ---------------------------------------------------------
  const memoryVideo = document.getElementById("memory-video");
  const memoryBgCanvas = document.getElementById("memory-video-bg");
  const memoryPosterOverlay = document.getElementById("memory-poster-overlay");

  if (memoryVideo && memoryBgCanvas) {
    const bgCtx = memoryBgCanvas.getContext("2d", { alpha: false });
    let ambientRafId = null;
    let lastDrawTime = 0;

    function drawAmbientFrame() {
      if (!bgCtx || memoryVideo.readyState < 2) return;
      const vw = memoryVideo.videoWidth;
      const vh = memoryVideo.videoHeight;
      if (!vw || !vh) return;

      const cw = memoryBgCanvas.width;
      const ch = memoryBgCanvas.height;
      const videoRatio = vw / vh;
      const canvasRatio = cw / ch;

      let sx = 0;
      let sy = 0;
      let sw = vw;
      let sh = vh;

      if (videoRatio > canvasRatio) {
        sw = vh * canvasRatio;
        sx = (vw - sw) / 2;
      } else {
        sh = vw / canvasRatio;
        sy = (vh - sh) / 2;
      }

      try {
        bgCtx.drawImage(memoryVideo, sx, sy, sw, sh, 0, 0, cw, ch);
      } catch (_) {
        // Ignore if frame is temporarily unavailable
      }
    }

    function ambientLoop(timestamp) {
      if (memoryVideo.paused || memoryVideo.ended) {
        ambientRafId = null;
        return;
      }
      if (timestamp - lastDrawTime >= 66) {
        drawAmbientFrame();
        lastDrawTime = timestamp;
      }
      ambientRafId = requestAnimationFrame(ambientLoop);
    }

    if (memoryPosterOverlay) {
      memoryPosterOverlay.addEventListener("click", () => {
        memoryPosterOverlay.classList.add("is-hidden");
        const playPromise = memoryVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {});
        }
        // Kecilkan volume backsound secara halus (tetap menyala, tidak mati)
        if (typeof audioController.setDucked === "function") {
          audioController.setDucked(true);
        }
      });
    }

    memoryVideo.addEventListener("loadeddata", drawAmbientFrame);
    memoryVideo.addEventListener("seeked", drawAmbientFrame);
    memoryVideo.addEventListener("pause", () => {
      drawAmbientFrame();
      // Kembalikan volume backsound ke normal saat video di-pause
      if (typeof audioController.setDucked === "function") {
        audioController.setDucked(false);
      }
    });
    memoryVideo.addEventListener("play", () => {
      if (memoryPosterOverlay) {
        memoryPosterOverlay.classList.add("is-hidden");
      }
      if (typeof audioController.setDucked === "function") {
        audioController.setDucked(true);
      }
    });
    memoryVideo.addEventListener("playing", () => {
      drawAmbientFrame();
      if (typeof audioController.setDucked === "function") {
        audioController.setDucked(true);
      }
      if (!ambientRafId) {
        ambientRafId = requestAnimationFrame(ambientLoop);
      }
    });
    memoryVideo.addEventListener("ended", () => {
      if (memoryPosterOverlay) {
        memoryPosterOverlay.classList.remove("is-hidden");
      }
      // Kembalikan volume backsound ke normal saat video selesai
      if (typeof audioController.setDucked === "function") {
        audioController.setDucked(false);
      }
    });
  }
})();
