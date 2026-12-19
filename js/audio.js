/**
 * Soaring Orchestral-Pop Anthem Controller (Inspired by Viva La Vida / Dreamers Energy)
 * Driving rhythmic string ostinato + warm stadium pulse + soaring uplifting melody.
 */
class AmbientAudioController {
  constructor(musicUrl) {
    this.musicUrl = musicUrl;
    this.isPlaying = false;
    this.audioEl = null;
    this.audioCtx = null;
    this.loopTimer = null;
    this.stepIndex = 0;

    // 32-step driving orchestral-pop chord & melody progression (Db/C# - Eb - Ab - Fm feel -> transposed to C/F/G for bright warmth: F - G - C - Am)
    this.ostinatoChords = [
      [349.23, 440.00, 523.25], // Fmaj
      [392.00, 493.88, 587.33], // Gmaj
      [261.63, 329.63, 392.00], // Cmaj
      [220.00, 261.63, 329.63]  // Amin
    ];

    // Soaring uplifting stadium melody
    this.melodyNotes = [
      523.25, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25,
      587.33, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33,
      659.25, 0, 783.99, 880.00, 1046.50, 0, 880.00, 783.99,
      659.25, 0, 587.33, 523.25, 440.00, 0, 523.25, 0
    ];

    this.bassNotes = [174.61, 196.00, 130.81, 110.00];
  }

  playOpenFanfare() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }

    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    // Sparkling "Ta-daa!" rising major chime arpeggio
    const fanfareNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51];

    fanfareNotes.forEach((freq, i) => {
      const startAt = now + i * 0.065;
      const isTop = i >= 3;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isTop ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(isTop ? 0.09 : 0.065, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + (isTop ? 1.15 : 0.45));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 1.2);
    });
  }

  start() {
    if (this.isPlaying) return;

    if (this.musicUrl) {
      const cfg = window.INVITATION_CONFIG || {};
      const loopStart = Number(cfg.musicLoopStart) || 0;
      const loopEnd = Number(cfg.musicLoopEnd) || 0;
      const maxVol = 0.55;

      if (!this.audioEl) {
        this.audioEl = new Audio(this.musicUrl);
        this.audioEl.loop = loopEnd <= loopStart;
        this.audioEl.volume = maxVol;
        this.audioEl.preload = "auto";

        if (loopEnd > loopStart) {
          // Loop hanya di bagian reff, dengan fade halus di ujung agar tidak terasa terpotong
          this.audioEl.addEventListener("timeupdate", () => {
            const el = this.audioEl;
            if (!el) return;
            const t = el.currentTime;
            const fade = 1.2;
            if (t >= loopEnd) {
              el.currentTime = loopStart;
              el.volume = 0.05;
            } else if (t >= loopEnd - fade) {
              el.volume = Math.max(0.05, maxVol * ((loopEnd - t) / fade));
            } else if (t <= loopStart + fade) {
              el.volume = Math.min(maxVol, 0.05 + maxVol * ((t - loopStart) / fade));
            } else {
              el.volume = maxVol;
            }
          });
        }
      }

      if (loopEnd > loopStart && this.audioEl.currentTime < loopStart) {
        const seekToStart = () => { this.audioEl.currentTime = loopStart; };
        if (this.audioEl.readyState >= 1) {
          seekToStart();
        } else {
          this.audioEl.addEventListener("loadedmetadata", seekToStart, { once: true });
        }
      }

      this.audioEl.play().catch(() => {});
      this.isPlaying = true;
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }

    this.isPlaying = true;
    this.scheduleNextStep();
  }

  stop() {
    this.isPlaying = false;
    if (this.audioEl) this.audioEl.pause();
    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.start();
    }
    return this.isPlaying;
  }

  scheduleNextStep() {
    if (!this.isPlaying || !this.audioCtx) return;

    const step = this.stepIndex % 32;
    const bar = Math.floor(step / 8);

    // Driving 8th-note orchestral string chord pulse (every 2 steps)
    if (step % 2 === 0) {
      this.playStringPulse(this.ostinatoChords[bar], step % 8 === 0);
    }

    // Warm stadium kick on beats
    if (step % 4 === 0) {
      this.playStadiumKick();
      this.playWarmBass(this.bassNotes[bar]);
    }

    // Soaring lead melody
    const melody = this.melodyNotes[step];
    if (melody > 0) {
      this.playSoaringLead(melody);
    }

    this.stepIndex += 1;
    this.loopTimer = setTimeout(() => this.scheduleNextStep(), 215);
  }

  playStringPulse(notes, isAccent) {
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(isAccent ? 1850 : 1250, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(isAccent ? 0.022 : 0.015, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  playStadiumKick() {
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playWarmBass(freq) {
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  playSoaringLead(freq) {
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.048, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.44);
  }
}

window.AmbientAudioController = AmbientAudioController;
