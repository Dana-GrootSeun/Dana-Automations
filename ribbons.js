// Background "paper scroll" ribbons with tool logos printed on them (logos: Simple Icons, CC0).
//
// Two ways to draw them:
//  - "live"   (Chrome/Edge/Firefox on computers): one fixed canvas; scrolling feeds the paper
//             along itself, so the logos travel and the strips twist as you scroll. The strips
//             also sway on their own and bend away from the mouse.
//  - "static" (Safari on computers, reduced motion): the strips are drawn ONCE down the whole
//             page and scroll with it natively. Safari scrolls on a separate thread, so anything
//             redrawn per scroll always trails your finger; drawing once makes it as smooth as text.
//  - phones: nothing here; brand.css uses assets/ribbon-left/right.webp as page backgrounds.
(() => {
  const LOGOS = ['claude', 'python', 'github', 'openai', 'canva', 'git', 'google', 'discord'];
  const FEED = 0.9;                // live: px of paper fed per px scrolled
  const TILE = 2048;               // static: page is drawn in tiles this tall (canvas size limits)
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const touch = window.matchMedia('(hover: none), (max-width: 760px)').matches;
  const isSafari = /^((?!chrome|chromium|crios|fxios|android|edg).)*safari/i.test(navigator.userAgent);
  const mode = isSafari || reducedMotion.matches ? 'static' : 'live';

  const canvas = document.querySelector('canvas.ribbons');
  if (!canvas || !canvas.getContext) return;
  // phones: brand.css paints the ribbons as repeating background pictures instead
  if (touch) { canvas.remove(); return; }

  const logoPaths = [];            // Path2D per logo, drawn in a 24x24 box
  let logosLoaded = 0;
  let width = 0;

  // Paper colour blended onto the page background, as a solid colour (no see-through seams).
  const PAGE = [42, 38, 32];       // --bg #2a2620
  const PAPER = [226, 208, 176];   // parchment
  const paperShade = (amount) => {
    const c = PAGE.map((v, i) => Math.round(v + (PAPER[i] - v) * amount));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };

  // edge colour follows the logo's cord colour
  let colour = '#4fc1b8';
  const readColour = () => {
    colour = getComputedStyle(root).getPropertyValue('--cord-glow').trim() || colour;
  };

  function strips() {
    const narrow = width < 760;
    const band = narrow ? 50 : 96;
    return [
      { x: narrow ? 0.06 : 0.12, sway: 0.1, waves: 1.3, phase: 0, twist: 1.6, band, speed: 1 },
      { x: narrow ? 0.94 : 0.88, sway: 0.09, waves: 1.1, phase: 2.2, twist: 1.25, band, speed: 0.8 },
    ];
  }

  // Centre line points from y=top to y=bottom; `bend(y)` gives the sway angle at each height.
  function line(s, top, bottom, step, bend) {
    const pts = [];
    let run = 0;
    for (let y = top; y <= bottom + step; y += step) {
      const p = { x: (s.x + s.sway * Math.sin(bend(y))) * width, y };
      if (pts.length) run += Math.hypot(p.x - pts[pts.length - 1].x, p.y - pts[pts.length - 1].y);
      p.s = run;
      pts.push(p);
    }
    return pts;
  }

  function paintStrip(ctx, s, pts, fed, withEdges) {
    const twistAt = (dist) => (dist + fed) / 260 * s.twist + s.phase;
    const half = s.band / 2;
    const widthAt = (c) => half * Math.max(0.08, Math.abs(c));

    // paper: one piece per step; width and shade follow the twist (front lit, back in shadow)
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
      const wa = widthAt(ca);
      const wb = widthAt(cb);
      const light = Math.abs((ca + cb) / 2);
      ctx.fillStyle = (ca + cb) / 2 >= 0 ? paperShade(0.2 + 0.2 * light) : paperShade(0.07 + 0.05 * light);
      const ex = (dx / len) * 0.6;   // overlap pieces slightly so no hairline gaps show
      const ey = (dy / len) * 0.6;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * wa - ex, a.y + ny * wa - ey);
      ctx.lineTo(b.x + nx * wb + ex, b.y + ny * wb + ey);
      ctx.lineTo(b.x - nx * wb + ex, b.y - ny * wb + ey);
      ctx.lineTo(a.x - nx * wa - ex, a.y - ny * wa - ey);
      ctx.closePath();
      ctx.fill();
    }

    // thin coloured edges, like the cord in the logo
    if (withEdges) {
      ctx.strokeStyle = colour;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      [1, -1].forEach((side) => {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const q = pts[Math.min(i + 1, pts.length - 1)];
          const o = pts[Math.max(i - 1, 0)];
          const len = Math.hypot(q.x - o.x, q.y - o.y) || 1;
          const w = widthAt(Math.cos(twistAt(p.s)));
          const x = p.x + side * (-(q.y - o.y) / len) * w;
          const y = p.y + side * ((q.x - o.x) / len) * w;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        });
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }

    // logos printed on the paper (they ride along with it when it is fed)
    const gap = s.band * 1.5;
    const size = s.band * 0.4;
    const total = pts[pts.length - 1].s;
    let k = 1;
    for (let dist = gap - (fed % gap); dist < total; dist += gap) {
      const index = Math.floor((dist + fed) / gap);
      const path = logoPaths[((index % LOGOS.length) + LOGOS.length) % LOGOS.length];
      while (k < pts.length - 1 && pts[k].s < dist) k++;
      const c = Math.cos(twistAt(dist));
      if (!path || c < 0.3) continue;                 // hidden on the back / edge-on
      const p = pts[k];
      const o = pts[k - 1];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.y - o.y, p.x - o.x) + Math.PI / 2);
      ctx.scale((size / 24) * c, size / 24);          // squash with the twist
      ctx.translate(-12, -12);
      ctx.fillStyle = `rgba(29,28,25,${0.35 + 0.4 * c})`;   // printed in the logo's ink
      ctx.fill(path);
      ctx.restore();
    }
  }

  /* ---------------- live mode: fixed canvas, paper feeds along on scroll ---------------- */
  // The strips also sway on their own and bend away from the mouse. Every point of a strip
  // hangs on a soft spring, so a bend eases in and wobbles back once the pointer moves on.
  const IDLE_AMP = 0.012;          // idle sway, as a share of the screen width
  const IDLE_SPEED = 0.45;         // idle sway speed (radians per second)
  const PUSH_RADIUS = 230;         // px around the pointer that the paper bends away from
  const PUSH_STRENGTH = 55;        // px the paper moves at the pointer itself
  const SMOOTH = 6;                // points either side averaged, so a bend is a soft curve, not a kink
  const SPRING_PULL = 0.08;        // how fast a point chases where it should be
  const SPRING_DAMP = 0.82;        // 1 = never settles, lower = less wobble

  function startLive() {
    const ctx = canvas.getContext('2d');
    let height = 0;
    const pointer = { x: 0, y: 0, on: false };
    const springs = [];            // per strip: offset and speed of every point

    const springsFor = (i, count) => {
      if (!springs[i] || springs[i].off.length !== count) {
        springs[i] = { off: new Float32Array(count), vel: new Float32Array(count), aim: new Float32Array(count), tmp: new Float32Array(count) };
      }
      return springs[i];
    };

    // average each point with its neighbours (twice), so the paper bends like a rope
    const soften = (aim, tmp) => {
      for (let pass = 0; pass < 2; pass++) {
        for (let k = 0; k < aim.length; k++) {
          let sum = 0;
          let n = 0;
          for (let j = Math.max(0, k - SMOOTH); j <= Math.min(aim.length - 1, k + SMOOTH); j++) { sum += aim[j]; n++; }
          tmp[k] = sum / n;
        }
        aim.set(tmp);
      }
    };

    const bend = (s, i, pts, time) => {
      const { off, vel, aim, tmp } = springsFor(i, pts.length);
      pts.forEach((p, k) => {
        aim[k] = 0;
        if (!pointer.on) return;
        const dx = p.x - pointer.x;
        const dist = Math.hypot(dx, p.y - pointer.y);
        if (dist < PUSH_RADIUS) {
          const near = 1 - dist / PUSH_RADIUS;
          aim[k] = Math.sign(dx || 1) * PUSH_STRENGTH * near * near;
        }
      });
      if (pointer.on) soften(aim, tmp);
      pts.forEach((p, k) => {
        const sway = IDLE_AMP * width * Math.sin(time * IDLE_SPEED * s.speed + (p.y / height) * 3 + s.phase);
        vel[k] = vel[k] * SPRING_DAMP + (sway + aim[k] - off[k]) * SPRING_PULL;
        off[k] += vel[k];
        p.x += off[k];
      });
    };

    const draw = (now) => {
      requestAnimationFrame(draw);   // browsers pause this while the tab is hidden
      const scroll = window.scrollY;
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      strips().forEach((s, i) => {
        const shift = scroll * 0.0011 * s.speed;   // the line slowly re-shapes as you scroll
        const pts = line(s, -0.12 * height, 1.12 * height, height / 120,
          (y) => ((y + 0.12 * height) / (1.24 * height)) * Math.PI * 2 * s.waves + s.phase + shift);
        bend(s, i, pts, now / 1000);
        paintStrip(ctx, s, pts, scroll * FEED * s.speed, true);
      });
    };
    const resize = () => {
      width = root.clientWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.height = `${height}px`;
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { pointer.on = false; });
    window.addEventListener('blur', () => { pointer.on = false; });
    window.addEventListener('resize', resize);
    new MutationObserver(readColour).observe(root, { attributes: true, attributeFilter: ['data-cord'] });
    resize();
    requestAnimationFrame(draw);
  }

  /* ---------------- static mode: drawn once down the page, scrolls natively ---------------- */
  function startStatic() {
    canvas.remove();
    const holder = document.createElement('div');
    holder.className = 'ribbons-static';
    holder.setAttribute('aria-hidden', 'true');
    // after the background layer, so the background doesn't paint over the ribbons
    const bgArt = document.querySelector('.bg-art');
    if (bgArt) bgArt.after(holder); else document.body.prepend(holder);
    let builtFor = '';

    const build = () => {
      const docH = root.scrollHeight;
      const key = `${root.clientWidth}x${Math.round(docH / 100)}`;
      if (key === builtFor) return;
      builtFor = key;
      width = root.clientWidth;
      const vh = window.innerHeight;
      // whole-page tiles add up: keep resolution modest so phones don't run short of memory
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      holder.textContent = '';
      holder.style.height = `${docH}px`;

      // one long line per strip for the whole page: about one bend per screen-and-a-half
      const lines = strips().map((s) => ({
        s,
        pts: line(s, -40, docH + 40, 14, (y) => (y / (1.4 * vh)) * Math.PI * 2 * (s.waves / 1.3) + s.phase),
      }));

      for (let top = 0; top < docH; top += TILE) {
        const h = Math.min(TILE, docH - top);
        const tile = document.createElement('canvas');
        tile.width = Math.round(width * dpr);
        tile.height = Math.round(h * dpr);
        tile.style.top = `${top}px`;
        tile.style.height = `${h}px`;
        const ctx = tile.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, -top * dpr);
        lines.forEach(({ s, pts }) => {
          // only the part of the line that falls inside this tile (plus a margin)
          const part = pts.filter((p) => p.y > top - 120 && p.y < top + h + 120);
          if (part.length > 1) paintStrip(ctx, s, part, 0, true);
        });
        holder.appendChild(tile);
      }
    };

    let timer;
    const rebuildSoon = () => { clearTimeout(timer); timer = setTimeout(build, 250); };
    window.addEventListener('resize', rebuildSoon);
    if ('ResizeObserver' in window) new ResizeObserver(rebuildSoon).observe(document.body);
    // Logos arrive after the first draw: rebuild once for them. The edges keep the first
    // cord colour here; re-drawing the whole page every colour change would cause hitches.
    onLogosLoaded = () => { builtFor = ''; rebuildSoon(); };
    rebuildSoon();
  }

  let onLogosLoaded = () => {};
  LOGOS.forEach(async (name, i) => {
    try {
      const text = await fetch(`assets/logos/${name}.svg`).then((r) => r.text());
      const d = new DOMParser().parseFromString(text, 'image/svg+xml').querySelector('path')?.getAttribute('d');
      if (d) logoPaths[i] = new Path2D(d);
    } catch { /* missing logo: that slot stays blank */ }
    if (++logosLoaded === LOGOS.length) onLogosLoaded();
  });

  readColour();
  if (mode === 'live') startLive(); else startStatic();
})();
