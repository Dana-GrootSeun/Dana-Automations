// Background "paper scroll" ribbons, drawn on one fixed canvas behind the page.
// Two twisting paper strips stay on screen; scrolling feeds the paper along itself,
// so the printed tool logos travel down the strip and the strip turns as it goes.
// Logos: Simple Icons (CC0), loaded from assets/logos/.
(() => {
  const LOGOS = ['claude', 'python', 'github', 'openai', 'canva', 'git', 'google', 'discord'];
  const FEED = 0.9;               // px of paper fed per px scrolled
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Phones get a lighter drawing: fewer points, normal resolution, no edge lines.
  const lite = window.matchMedia('(hover: none), (max-width: 760px)').matches;
  const SAMPLES = lite ? 56 : 120;          // points along each strip
  const MAX_DPR = lite ? 1 : 1.5;           // canvas resolution cap

  const canvas = document.querySelector('canvas.ribbons');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');

  const logoPaths = [];           // Path2D per logo, drawn in a 24x24 box
  let width = 0;
  let height = 0;
  let frame;

  LOGOS.forEach(async (name, i) => {
    try {
      const text = await fetch(`assets/logos/${name}.svg`).then((r) => r.text());
      const d = new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('path')?.getAttribute('d');
      if (d) { logoPaths[i] = new Path2D(d); redrawAll(); }
    } catch { /* missing logo: that slot stays blank */ }
  });

  // Paper colour blended onto the page background, as a solid colour.
  const PAGE = [42, 38, 32];        // --bg #2a2620
  const PAPER = [226, 208, 176];    // parchment
  function paperShade(amount) {
    const c = PAGE.map((v, i) => Math.round(v + (PAPER[i] - v) * amount));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }

  // Strip settings. x is a fraction of the screen width; each strip sways and twists.
  function strips() {
    const narrow = width < 760;
    const band = narrow ? 50 : 96;
    return [
      { x: narrow ? 0.06 : 0.12, sway: narrow ? 0.1 : 0.1, waves: 1.3, phase: 0, twist: 1.6, band, speed: 1 },
      { x: narrow ? 0.94 : 0.88, sway: narrow ? 0.1 : 0.09, waves: 1.1, phase: 2.2, twist: 1.25, band, speed: 0.8 },
    ];
  }

  // Centre line of a strip on screen; it slowly re-shapes as you scroll so it snakes.
  function centreLine(s, scroll) {
    const pts = [];
    const shift = scroll * 0.0011 * s.speed;
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i / SAMPLES;
      const y = -0.12 * height + t * 1.24 * height;
      const x = (s.x + s.sway * Math.sin(t * Math.PI * 2 * s.waves + s.phase + shift)) * width;
      pts.push({ x, y });
    }
    // distance along the line for each point
    let run = 0;
    pts.forEach((p, i) => {
      if (i) run += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
      p.s = run;
    });
    return pts;
  }

  function drawStrip(s, scroll, colour) {
    const pts = centreLine(s, scroll);
    const fed = scroll * FEED * s.speed;          // how far the paper has been pulled
    const twistAt = (dist) => (dist + fed) / 260 * s.twist + s.phase;

    // paper: one quad per step, width and shade follow the twist (front = lighter)
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const ca = Math.cos(twistAt(a.s));
      const cb = Math.cos(twistAt(b.s));
      const wa = (s.band / 2) * Math.max(0.08, Math.abs(ca));
      const wb = (s.band / 2) * Math.max(0.08, Math.abs(cb));
      const front = (ca + cb) / 2 >= 0;
      const light = Math.abs((ca + cb) / 2);
      // solid colours (no see-through overlap seams): front face lit, back face in shadow
      ctx.fillStyle = front ? paperShade(0.2 + 0.2 * light) : paperShade(0.07 + 0.05 * light);
      // each piece overlaps the next by 1px so no hairline gaps show
      const ex = (dx / len) * 0.6;
      const ey = (dy / len) * 0.6;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * wa - ex, a.y + ny * wa - ey);
      ctx.lineTo(b.x + nx * wb + ex, b.y + ny * wb + ey);
      ctx.lineTo(b.x - nx * wb + ex, b.y - ny * wb + ey);
      ctx.lineTo(a.x - nx * wa - ex, a.y - ny * wa - ey);
      ctx.closePath();
      ctx.fill();
    }

    // thin coloured edges, like the cord in the logo (skipped on phones)
    if (lite) { drawLogos(s, pts, fed, twistAt); return; }
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.2;
    [1, -1].forEach((side) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)];
        const o = pts[Math.max(i - 1, 0)];
        const len = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        const w = (s.band / 2) * Math.max(0.08, Math.abs(Math.cos(twistAt(p.s))));
        const x = p.x + side * (-(q.y - o.y) / len) * w;
        const y = p.y + side * ((q.x - o.x) / len) * w;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    drawLogos(s, pts, fed, twistAt);
  }

  // logos printed on the paper: they ride along with it as it is fed
  function drawLogos(s, pts, fed, twistAt) {
    const gap = s.band * 1.5;
    const total = pts[pts.length - 1].s;
    const size = s.band * 0.4;
    for (let dist = gap - (fed % gap); dist < total; dist += gap) {
      const index = Math.floor((dist + fed) / gap);
      const path = logoPaths[((index % LOGOS.length) + LOGOS.length) % LOGOS.length];
      if (!path) continue;
      const k = pts.findIndex((p) => p.s >= dist);
      if (k < 1) continue;
      const p = pts[k];
      const o = pts[k - 1];
      const c = Math.cos(twistAt(dist));
      if (c < 0.3) continue;                       // hide on the back / edge-on
      const angle = Math.atan2(p.y - o.y, p.x - o.x) + Math.PI / 2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(angle);
      ctx.scale((size / 24) * c, size / 24);       // squash with the twist
      ctx.translate(-12, -12);
      ctx.fillStyle = `rgba(29,28,25,${0.35 + 0.4 * c})`;   // printed in the logo's ink
      ctx.fill(path);
      ctx.restore();
    }
  }

  // the edge colour follows the logo's cord colour; read it only when that changes
  let colour = '#4fc1b8';
  function readColour() {
    colour = getComputedStyle(root).getPropertyValue('--cord-glow').trim() || colour;
  }

  let lastScroll = -1;
  function draw() {
    const scroll = reducedMotion.matches ? 0 : window.scrollY;
    if (scroll === lastScroll && !needsFullDraw) return;
    lastScroll = scroll;
    needsFullDraw = false;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    strips().forEach((s) => drawStrip(s, scroll, colour));
  }

  let needsFullDraw = true;
  function requestDraw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }
  function redrawAll() {
    needsFullDraw = true;
    requestDraw();
  }

  function resize() {
    const newWidth = root.clientWidth;
    // Phone address bars grow and shrink while scrolling, which fires resize. Rebuilding the
    // canvas mid-scroll causes stutter, so only rebuild for a new width or a taller screen.
    if (newWidth === width && window.innerHeight <= height) return;
    height = newWidth === width ? Math.max(height, window.innerHeight) : window.innerHeight;
    width = newWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.height = `${height}px`;   // keep the drawing unstretched when the bar hides
    redrawAll();
  }

  window.addEventListener('scroll', requestDraw, { passive: true });
  window.addEventListener('resize', resize);
  // the cord colour changes every few seconds: re-read it and redraw so the edges follow
  new MutationObserver(() => { readColour(); redrawAll(); })
    .observe(root, { attributes: true, attributeFilter: ['data-cord'] });
  readColour();
  resize();
})();
