// Full-screen animated 2D Canvas jumpscare engine (60fps, zero external images!)
// Multi-stage lunge: strobe snap -> jittering creature + chomping jaws + speed lines -> recoil fade!

export class JumpscareAnimator {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.active = false;
    this.kind = 0;
    this.t = 0;
    this.duration = 0.88;
    this.onDone = null;
    this.raf = null;
    this.lastTs = 0;
  }

  play(kind = 0, onDone = null) {
    this.kind = Math.abs(kind) % 4;
    this.t = 0;
    this.active = true;
    this.onDone = onDone;
    this.canvas.classList.remove('hidden');
    this.resize();
    this.lastTs = performance.now();
    if (this.raf) cancelAnimationFrame(this.raf);
    this.loop(this.lastTs);
  }

  stop() {
    this.active = false;
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    this.canvas.classList.add('hidden');
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(window.innerWidth * dpr);
    this.canvas.height = Math.round(window.innerHeight * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  loop(now) {
    if (!this.active) return;
    const dt = Math.min(0.05, (now - this.lastTs) / 1000);
    this.lastTs = now;
    this.t += dt;
    if (this.t >= this.duration) {
      const done = this.onDone;
      this.stop();
      if (done) done();
      return;
    }
    this.draw();
    this.raf = requestAnimationFrame((ts) => this.loop(ts));
  }

  draw() {
    const ctx = this.ctx;
    const w = window.innerWidth, h = window.innerHeight;
    const p = this.t / this.duration;
    const lunge = p < 0.22 ? Math.pow(p / 0.22, 0.45) : 1 + Math.sin(p * 18) * 0.06;
    const alpha = p > 0.8 ? (1 - p) / 0.2 : 1;
    const strobe = Math.sin(this.t * 58) > 0;

    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // Dramatic strobe backdrop
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.68);
    if (this.kind === 0) {
      bg.addColorStop(0, strobe ? 'rgba(255,42,109,0.72)' : 'rgba(90,10,130,0.85)');
      bg.addColorStop(1, 'rgba(10,0,22,0.98)');
    } else if (this.kind === 1) {
      bg.addColorStop(0, strobe ? 'rgba(255,215,0,0.68)' : 'rgba(220,20,60,0.78)');
      bg.addColorStop(1, 'rgba(18,5,24,0.97)');
    } else if (this.kind === 2) {
      bg.addColorStop(0, strobe ? 'rgba(0,245,212,0.62)' : 'rgba(20,90,110,0.78)');
      bg.addColorStop(1, 'rgba(4,12,24,0.98)');
    } else {
      bg.addColorStop(0, strobe ? 'rgba(255,100,0,0.72)' : 'rgba(80,10,95,0.84)');
      bg.addColorStop(1, 'rgba(12,4,16,0.98)');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Radial speed lines!
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = strobe ? 'rgba(255,255,255,0.34)' : 'rgba(255,42,109,0.3)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + this.t * 4;
      const r1 = 90 + (i % 3) * 35;
      const r2 = Math.max(w, h) * 0.72;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }

    // Jittering creature lunge!
    const jx = (Math.random() - 0.5) * 26 * (1 - p * 0.4);
    const jy = (Math.random() - 0.5) * 22 * (1 - p * 0.4);
    const baseScale = (Math.min(w, h) / 390) * (0.42 + lunge * 0.78);
    ctx.translate(jx, jy);
    ctx.scale(baseScale, baseScale);

    const chomp = Math.abs(Math.sin(this.t * 24));
    if (this.kind === 0) this.drawKraken(ctx, chomp);
    else if (this.kind === 1) this.drawClown(ctx, chomp);
    else if (this.kind === 2) this.drawSkull(ctx, chomp);
    else this.drawTiki(ctx, chomp);

    // Punchy caption text
    const labels = ['DON’T BLINK!', 'HONK HONK!', 'BEHIND YOU!', 'TOO LATE!'];
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.fillText(labels[this.kind], 4, 174);
    ctx.fillStyle = strobe ? '#ffe066' : '#ff595e';
    ctx.fillText(labels[this.kind], 0, 170);

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawKraken(ctx, chomp) {
    // 6 curling tentacles grabbing inward around screen!
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const yOff = -120 + Math.floor(i / 2) * 115;
      const reach = 40 + chomp * 48;
      ctx.strokeStyle = '#7b2cbf'; ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * 280, yOff);
      ctx.quadraticCurveTo(side * 150, yOff + Math.sin(this.t * 20 + i) * 35, side * reach, yOff + 20);
      ctx.stroke();
      ctx.fillStyle = '#f15bb5';
      for (let s = 0.25; s < 0.9; s += 0.25) {
        ctx.beginPath(); ctx.arc(side * (260 - s * (260 - reach)), yOff + 10, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Giant pulsing abyssal eye!
    ctx.fillStyle = '#1b0729'; ctx.strokeStyle = '#ff2a6d'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(0, -10, 138, 84 + chomp * 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath(); ctx.arc(0, -10, 68, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d0314';
    ctx.beginPath(); ctx.ellipse(0, -10, 14 + chomp * 12, 62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-26, -34, 13, 0, Math.PI * 2); ctx.fill();
  }

  drawClown(ctx, chomp) {
    ctx.fillStyle = '#ff2b2b';
    ctx.beginPath(); ctx.arc(-112, -56, 46, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(112, -56, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff5e4'; ctx.strokeStyle = '#221633'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(0, -10, 114, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glowing green eyes
    [-46, 46].forEach((ex) => {
      ctx.fillStyle = '#1a1130'; ctx.beginPath(); ctx.arc(ex, -36, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#39ff14'; ctx.beginPath(); ctx.arc(ex, -36, 9 + chomp * 4, 0, Math.PI * 2); ctx.fill();
    });
    // Snapping jaws!
    const open = 30 + chomp * 46;
    ctx.fillStyle = '#ff2a6d';
    ctx.beginPath(); ctx.ellipse(0, 48, 76, open, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (let tx = -54; tx <= 54; tx += 18) {
      ctx.beginPath(); ctx.moveTo(tx - 7, 48 - open * 0.72); ctx.lineTo(tx, 48 - open * 0.25); ctx.lineTo(tx + 7, 48 - open * 0.72); ctx.fill();
      ctx.beginPath(); ctx.moveTo(tx - 7, 48 + open * 0.72); ctx.lineTo(tx, 48 + open * 0.25); ctx.lineTo(tx + 7, 48 + open * 0.72); ctx.fill();
    }
    ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(0, -4, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  drawSkull(ctx, chomp) {
    ctx.fillStyle = '#d9fff6'; ctx.strokeStyle = '#0e242c'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, -28, 108, Math.PI, 0); ctx.lineTo(94, 48); ctx.lineTo(66, 98 + chomp * 24);
    ctx.lineTo(-66, 98 + chomp * 24); ctx.lineTo(-94, 48); ctx.closePath(); ctx.fill(); ctx.stroke();
    [-42, 42].forEach((ex) => {
      ctx.fillStyle = '#0a1622'; ctx.beginPath(); ctx.ellipse(ex, -22, 28, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#00f5d4'; ctx.beginPath(); ctx.arc(ex, -22, 10 + chomp * 6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#0a1622';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-16, 40); ctx.lineTo(16, 40); ctx.closePath(); ctx.fill();
    for (let tx = -42; tx <= 42; tx += 21) {
      ctx.fillRect(tx - 5, 58, 10, 32 + chomp * 18);
    }
  }

  drawTiki(ctx, chomp) {
    ctx.fillStyle = '#381552'; ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-98, -118); ctx.lineTo(98, -118); ctx.lineTo(78, 114); ctx.lineTo(-78, 114); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Glowing angry eyes
    ctx.fillStyle = '#ff595e';
    ctx.beginPath(); ctx.moveTo(-72, -56); ctx.lineTo(-14, -22); ctx.lineTo(-68, -8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(72, -56); ctx.lineTo(14, -22); ctx.lineTo(68, -8); ctx.closePath(); ctx.fill();
    // Chattering gold zigzag teeth!
    ctx.fillStyle = '#ffe066';
    const gape = 10 + chomp * 26;
    for (let tx = -56; tx <= 56; tx += 22) {
      ctx.fillRect(tx - 6, 42 - gape, 12, 22);
      ctx.fillRect(tx - 6, 52 + gape, 12, 22);
    }
  }
}
