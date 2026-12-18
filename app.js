(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 680px)').matches;

  // 1. One-time subtle section reveal
  const sections = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !prefersReduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -10px 0px' });
    sections.forEach((el) => io.observe(el));
  } else {
    sections.forEach((el) => el.classList.add('is-in'));
  }

  // 2. Scroll-reactive cosmic map parallax (stars + band + planet + nebula + receding cat)
  const canvas = document.getElementById('starfield');
  const planet = document.getElementById('cosmic-planet');
  const nebula = document.getElementById('cosmic-nebula');
  const band = document.getElementById('cosmic-band');
  const catWrap = document.getElementById('cat-constellation');

  let scrollY = window.scrollY || 0;
  let scrollTick = false;

  function updateParallax() {
    const factor = isMobile ? 0.55 : 1;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));

    if (nebula) {
      const ny = -ratio * Math.min(240, window.innerHeight * 0.32) * factor;
      const nx = Math.sin(ratio * Math.PI * 2) * 14 * factor;
      nebula.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
    }
    if (band) {
      const by = -ratio * Math.min(260, window.innerHeight * 0.34) * factor;
      const rot = -21 + ratio * 16 * factor;
      band.style.transform = `translate3d(0, ${by.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    }
    if (planet) {
      const py = -ratio * Math.min(340, window.innerHeight * 0.44) * factor;
      const px = -ratio * 90 * factor;
      const prot = ratio * 22 * factor;
      planet.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${prot.toFixed(2)}deg)`;
    }
    if (catWrap) {
      const progress = Math.min(1, Math.max(0, scrollY / Math.max(420, window.innerHeight * 0.8)));
      const ty = (-scrollY * 0.12 * factor).toFixed(1);
      const scale = (1 - progress * 0.14 * factor).toFixed(3);
      const opacity = (1 - progress * 0.76).toFixed(3);
      const blur = (progress * 2.6 * factor).toFixed(2);
      catWrap.style.transform = `translate3d(0, ${ty}px, 0) scale(${scale})`;
      catWrap.style.opacity = opacity;
      catWrap.style.filter = `blur(${blur}px)`;
    }
    scrollTick = false;
  }

  if (!prefersReduced) {
    window.addEventListener('scroll', () => {
      scrollY = window.scrollY || 0;
      if (!scrollTick) {
        scrollTick = true;
        requestAnimationFrame(updateParallax);
      }
    }, { passive: true });
    updateParallax();
  }

  // 3. Crisp Rolls-Royce-like starlight sky: 3 parallax depths, soft glow halos,
  //    delicate 4-point glints, constellation links, and occasional shooting stars.
  if (canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let w = 0, h = 0;
    const dpr = 1;
    const stars = [];
    const links = [];
    let shooting = null;
    let nextShootAt = 0;
    let lastStarDraw = 0;

    const DEPTH_FAR = isMobile ? 0.05 : 0.09;
    const DEPTH_MID = isMobile ? 0.11 : 0.20;
    const DEPTH_NEAR = isMobile ? 0.20 : 0.42;
    const MAX_LINK_DIST = isMobile ? 74 : 108;
    const LINK_OPACITY = 0.22;

    function initStars() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      stars.length = 0;
      const count = isMobile
        ? 110
        : Math.min(270, Math.max(185, Math.floor((w * h) / 5600)));

      for (let i = 0; i < count; i++) {
        const tierRoll = Math.random();
        let depth, r, baseA, glow, sparkle;
        if (tierRoll < 0.16) {
          depth = DEPTH_NEAR;
          r = Math.random() * 0.9 + 1.25;
          baseA = 0.96;
          glow = true;
          sparkle = Math.random() < 0.42;
        } else if (tierRoll < 0.50) {
          depth = DEPTH_MID;
          r = Math.random() * 0.7 + 0.75;
          baseA = 0.76;
          glow = Math.random() < 0.22;
          sparkle = false;
        } else {
          depth = DEPTH_FAR;
          r = Math.random() * 0.45 + 0.42;
          baseA = 0.50;
          glow = false;
          sparkle = false;
        }
        const tintRoll = Math.random();
        const tint = tintRoll < 0.26
          ? 'rgba(182,172,255,'
          : tintRoll < 0.36
            ? 'rgba(170,225,255,'
            : 'rgba(248,248,255,';
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r,
          depth,
          baseA,
          glow,
          sparkle,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.024 + 0.008,
          tint,
        });
      }

      links.length = 0;
      for (let i = 0; i < stars.length; i++) {
        let bestJ = -1, bestD = MAX_LINK_DIST;
        for (let j = 0; j < stars.length; j++) {
          if (i === j) continue;
          if (Math.abs(stars[i].depth - stars[j].depth) > 0.08) continue;
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < bestD) { bestD = d; bestJ = j; }
        }
        if (bestJ !== -1 && Math.random() < 0.55) links.push([i, bestJ]);
      }

      nextShootAt = performance.now() + 3500 + Math.random() * 8000;
    }

    initStars();
    window.addEventListener('resize', initStars, { passive: true });

    function maybeStartShootingStar(now) {
      if (shooting || now < nextShootAt) return;
      const fromLeft = Math.random() < 0.5;
      const startX = fromLeft ? -40 : w + 40;
      const startY = Math.random() * h * 0.5;
      const endX = fromLeft ? w * 0.55 + Math.random() * w * 0.3 : w * 0.15 - Math.random() * w * 0.3;
      const endY = startY + h * (0.28 + Math.random() * 0.22);
      shooting = { startX, startY, endX, endY, start: now, dur: 900 + Math.random() * 500 };
    }

    function drawShootingStar(now) {
      if (!shooting) return;
      const t = (now - shooting.start) / shooting.dur;
      if (t >= 1) { shooting = null; nextShootAt = now + 5500 + Math.random() * 11000; return; }
      const ease = t < 0.15 ? (t / 0.15) : 1 - Math.pow((t - 0.15) / 0.85, 1.4);
      const x = shooting.startX + (shooting.endX - shooting.startX) * t;
      const y = shooting.startY + (shooting.endY - shooting.startY) * t;
      const tailX = x - (shooting.endX - shooting.startX) * 0.09;
      const tailY = y - (shooting.endY - shooting.startY) * 0.09;
      const grad = ctx.createLinearGradient(tailX, tailY, x, y);
      grad.addColorStop(0, 'rgba(196,190,255,0)');
      grad.addColorStop(1, `rgba(240,238,255,${(0.92 * ease).toFixed(3)})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${ease.toFixed(3)})`;
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    let frame = 0;
    function draw(now) {
      if (!prefersReduced) {
        requestAnimationFrame(draw);
        if (document.hidden || (now - lastStarDraw < 42)) return;
        lastStarDraw = now;
      }
      frame++;
      ctx.clearRect(0, 0, w, h);

      const curY = new Array(stars.length);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        curY[i] = ((s.y - scrollY * s.depth) % h + h) % h;
      }

      // Constellation links
      ctx.lineWidth = 0.85;
      for (let k = 0; k < links.length; k++) {
        const [i, j] = links[k];
        const yi = curY[i], yj = curY[j];
        const dx = stars[i].x - stars[j].x;
        const dy = yi - yj;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > MAX_LINK_DIST) continue;
        const a = LINK_OPACITY * (1 - dist / MAX_LINK_DIST);
        ctx.strokeStyle = `rgba(155,144,255,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(stars[i].x, yi);
        ctx.lineTo(stars[j].x, yj);
        ctx.stroke();
      }

      // Twinkling stars + subtle halos + 4-point glints
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const y = curY[i];
        const wave = prefersReduced ? 1 : (0.5 + 0.5 * Math.sin(frame * s.speed + s.phase));
        const twinkle = 0.42 + 0.58 * wave;
        const alpha = Math.min(1, s.baseA * twinkle);

        if (s.glow) {
          ctx.beginPath();
          ctx.arc(s.x, y, s.r * 3.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(156,144,255,${(alpha * 0.16).toFixed(3)})`;
          ctx.fill();
        }

        if (s.sparkle && wave > 0.55) {
          const arm = s.r * (2.6 + wave * 2.2);
          ctx.strokeStyle = `rgba(242,240,255,${(alpha * 0.52).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, y);
          ctx.lineTo(s.x + arm, y);
          ctx.moveTo(s.x, y - arm);
          ctx.lineTo(s.x, y + arm);
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.tint + alpha.toFixed(3) + ')';
        ctx.fill();
      }

      if (!prefersReduced) {
        maybeStartShootingStar(now);
        drawShootingStar(now);
      }
    }

    if (prefersReduced) {
      draw(performance.now());
    } else {
      requestAnimationFrame(draw);
    }
  }

  // 3b. Subtle floating terminal glyphs — NO vertical trails/paths, clean clearRect every frame
  const matrixCanvas = document.getElementById('matrix-rain');
  if (matrixCanvas && !prefersReduced) {
    const mctx = matrixCanvas.getContext('2d', { alpha: true });
    let mw = 0, mh = 0;
    const mdpr = 1;
    const glyphs = '01<>[]{}=+*^?#/\\-_|';
    const fontSize = isMobile ? 13 : 14;
    let particles = [];
    let lastGlyphDraw = 0;

    function initGlyphs() {
      mw = window.innerWidth;
      mh = window.innerHeight;
      matrixCanvas.width = Math.floor(mw * mdpr);
      matrixCanvas.height = Math.floor(mh * mdpr);
      matrixCanvas.style.width = mw + 'px';
      matrixCanvas.style.height = mh + 'px';
      mctx.setTransform(mdpr, 0, 0, mdpr, 0, 0);
      mctx.font = fontSize + 'px ui-monospace, Menlo, Consolas, monospace';
      mctx.textBaseline = 'middle';
      mctx.textAlign = 'center';

      const count = isMobile ? 14 : 28;
      const now = performance.now();
      particles = new Array(count).fill(0).map(() => ({
        x: Math.random() * mw,
        y: Math.random() * mh,
        vy: 0.18 + Math.random() * 0.28,
        char: glyphs[Math.floor(Math.random() * glyphs.length)],
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.012 + Math.random() * 0.014,
        maxAlpha: 0.12 + Math.random() * 0.14,
        nextSwapAt: now + 900 + Math.random() * 2200,
        isMint: Math.random() < 0.35,
      }));
    }
    initGlyphs();
    window.addEventListener('resize', initGlyphs, { passive: true });

    function drawGlyphs(now) {
      requestAnimationFrame(drawGlyphs);
      if (document.hidden || (now - lastGlyphDraw < 50)) return;
      lastGlyphDraw = now;
      // Clean clear every frame — zero lit trails or vertical streaks
      mctx.clearRect(0, 0, mw, mh);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.vy * 2.5;
        p.phase += p.pulseSpeed * 2.5;

        if (now > p.nextSwapAt) {
          p.char = glyphs[Math.floor(Math.random() * glyphs.length)];
          p.nextSwapAt = now + 900 + Math.random() * 2200;
        }
        if (p.y > mh + 24) {
          p.y = -20;
          p.x = Math.random() * mw;
        }

        const alpha = p.maxAlpha * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(p.phase)));
        mctx.fillStyle = p.isMint
          ? `rgba(150, 235, 205, ${alpha.toFixed(3)})`
          : `rgba(156, 144, 255, ${alpha.toFixed(3)})`;
        mctx.fillText(p.char, p.x, p.y);
      }
    }
    requestAnimationFrame(drawGlyphs);
  }

  // 4. Cat paw stamp on click (normal cursor untouched)
  if (!prefersReduced) {
    const pawSvg = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><ellipse cx="6" cy="9" rx="2.2" ry="2.8" fill="#8B7FFF"/><ellipse cx="10.4" cy="5.6" rx="2.2" ry="2.8" fill="#8B7FFF"/><ellipse cx="15.2" cy="5.6" rx="2.2" ry="2.8" fill="#8B7FFF"/><ellipse cx="19.2" cy="9.4" rx="2.2" ry="2.8" fill="#8B7FFF"/><path d="M7.6 16.6c0-3.2 2.4-5.4 5-5.4s5 2.2 5 5.4c0 2.3-1.9 3.4-5 3.4s-5-1.1-5-3.4z" fill="#8B7FFF"/></svg>';
    document.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const paw = document.createElement('span');
      paw.className = 'paw-stamp';
      paw.innerHTML = pawSvg;
      paw.style.left = e.clientX + 'px';
      paw.style.top = e.clientY + 'px';
      paw.style.setProperty('--rot', (Math.random() * 40 - 20).toFixed(1) + 'deg');
      document.body.appendChild(paw);
      paw.addEventListener('animationend', () => paw.remove(), { once: true });
      setTimeout(() => paw.remove(), 700);
    }, { passive: true });
  }

  // 5. Keyboard support for ES/EN toggle
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const cb = document.getElementById('lang-toggle');
        if (cb) cb.checked = !cb.checked;
      }
    });
  });
})();
