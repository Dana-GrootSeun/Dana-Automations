// Home page: the logo's computer mouse follows you down the page, trailing its cord.
// The cord squiggles down one side with evenly spaced bends and one loop, then sweeps across
// in the empty gap between two sections and carries on down the other side. It never sits
// behind the centred text. Undo: remove this <script> tag and the "cord trail" block in home.css.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const MOUSE_AT = 0.6;        // the mouse rides 60% of the way down the screen
  const SWEEP_SCROLL = 140;    // extra scroll given to each sweep, so the mouse glides across
  const LOOP_SCROLL = 50;      // and to each loop
  const TEASER_SCROLL = 280;   // and to each word or doodle, so you can watch it being written
  // What the cord writes in the gap just above each section (cord-words.js has the letters:
  // a c e h l m o, plus the doodles "stickman", "hips" and "detective"). Sections not listed get a plain sweep.
  const TEASERS = {
    work: 'hello', videos: 'hips', about: 'lol', process: 'stickman',
    problems: 'detective', services: 'ooh', faq: 'hmm', contact: 'call me',
  };
  const EASE_MS = 110;         // how softly the mouse catches up with the scroll
  const WORD_TURN = 110;       // px above and below a word's gap the cord uses to turn in and out
  const LOOP_DRIFT = 0.2;     // how far a loop slides down per turn, x its size: small keeps it round, never pointy
  const STEP = 6;             // px between the points the cord is built from
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const pageTop = (el) => el.getBoundingClientRect().top + scrollY;
  const sky = document.querySelector('.sky');
  // The element whose left edge sets the empty margin the cord runs in. Pages can mark their own with data-cord-wrap.
  const wrap = document.querySelector('[data-cord-wrap]') || document.querySelector('main .wrap');
  if (!sky || !wrap) return;

  const make = (tag, attrs, parent) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    if (parent) parent.appendChild(node);
    return node;
  };

  const svg = make('svg', { class: 'cord-trail', 'aria-hidden': 'true', focusable: 'false' });
  const lines = make('g', { class: 'cord-lines' }, svg);
  const mouse = make('g', { class: 'cord-mouse' }, svg);
  // Same mouse as the logo, drawn around 0,0 (where the cord plugs in), palm pointing along +x.
  make('rect', { class: 'body', x: 0, y: -25, width: 84, height: 50, rx: 25 }, mouse);
  make('path', { class: 'line', d: 'M0,0 H30' }, mouse);
  make('path', { class: 'line', d: 'M34,-23 C42,-12 42,12 34,23' }, mouse);
  make('rect', { class: 'wheel', x: 10, y: -5, width: 14, height: 10, rx: 5 }, mouse);
  sky.after(svg);

  const lettering = window.hireLettering;

  // ---------- where the cord may go ----------
  function measure() {
    const width = document.documentElement.clientWidth;
    const gutter = Math.max(12, wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft));
    // sections, plus any element inside one that asks for a word (the footer's "hire me")
    const sections = [...document.querySelectorAll('main > section, main section [data-cord]')];
    // crossings happen in the padding between sections, where there is no text
    // A section's data-cord="words" picks what the cord writes above it (else the TEASERS list, else a plain sweep).
    const crossings = sections.map((s) => ({ id: s.id, word: s.dataset.cord, light: s.hasAttribute('data-cord-light'), y: pageTop(s) + (lettering && s.id === 'experience' ? 36 : 0), band: parseFloat(getComputedStyle(s).paddingTop) * 0.8 }));
    const last = sections[sections.length - 1];
    // a word element at the very bottom: let the cord carry on a little past it
    const end = last.matches('main > section') ? pageTop(last) + last.offsetHeight * 0.6 : pageTop(last) + last.offsetHeight + (lettering ? 30 : 100);
    return { width, gutter, crossings, end };
  }

  // Everything scales with the empty space beside the content (wide on desktop, 20px on phones).
  function sizes(width, gutter) {
    const center = lettering ? Math.max(15, gutter / 2) : gutter / 2;
    const amp = clamp(gutter * 0.18, 5, 36);
    const loop = Math.min(26, (center - amp - 6) / 2);
    return {
      width, center, amp,
      letter: clamp(width / 34, 24, 42),      // height of a small handwritten letter (24 keeps it readable on phones)
      half: Math.max(70, amp * 3),            // distance from one bend to the next (long, soft bends)
      loop: loop >= 9 ? loop : 0,              // phones have no room for a loop
      scale: clamp((gutter - center - amp) / 25, 0.34, 0.6),
    };
  }

  // ---------- cord shapes, as lists of [x, y] points ----------
  // x swings between the inner bend (phase 0) and the outer bend (phase 1) and back.
  function wave(cx, out, amp, y0, y1, phase0, half) {
    const n = Math.max(2, Math.ceil((y1 - y0) / STEP));
    return Array.from({ length: n + 1 }, (_, i) => {
      const y = y0 + ((y1 - y0) * i) / n;
      return [cx - out * amp * Math.cos(Math.PI * (phase0 + (y - y0) / half)), y];
    });
  }

  // One loop bulging away from the text. Starts and ends heading straight down, crosses itself once.
  function curl(x, y, out, r) {
    const k = r * LOOP_DRIFT;
    return Array.from({ length: 49 }, (_, i) => {
      const t = (Math.PI * 2 * i) / 48;
      return [x + out * r * (1 - Math.cos(t)), y + k * t + r * Math.sin(t)];
    });
  }

  // A cubic curve from a to d, bending towards b and c.
  function cubic(a, b, c, d) {
    const n = Math.max(2, Math.ceil((Math.hypot(d[0] - a[0], d[1] - a[1]) * 1.3) / STEP));
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      return [0, 1].map((k) => w[0] * a[k] + w[1] * b[k] + w[2] * c[k] + w[3] * d[k]);
    });
  }

  // A smooth S across the page; starts and ends heading straight down.
  function sweep(x0, y0, x1, y1) {
    const c = (y1 - y0) * 0.75;
    return cubic([x0, y0], [x0, y0 + c], [x1, y1 - c], [x1, y1]);
  }

  // Smooth curve through a few key points (Catmull-Rom). A repeated point makes a sharp corner.
  function through(keys) {
    const pts = [keys[0]];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i - 1] || keys[i], b = keys[i], c = keys[i + 1], d = keys[i + 2] || c;
      const n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3);
      for (let j = 1; j <= n; j++) {
        const t = j / n, t2 = t * t, t3 = t2 * t;
        pts.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
      }
    }
    return pts;
  }

  // A sweep that writes a word (or draws the stick man) in the middle of the gap on its way across.
  // Going right to left it traces the same shape backwards, so the word still reads normally.
  // gap: height of the empty space between the sections, which the word itself must fit in.
  function teaserSweep(x0, y0, x1, y1, name, s, gap) {
    const dir = x1 > x0 ? 1 : -1;
    const { width, points } = lettering ? lettering(name) : window.cordWords.shape(name);
    const doodle = !lettering && window.cordWords.isDoodle(name) ? 1.5 : 1;   // stick men stand a bit taller than the words
    const top = Math.max(...points.map(([, v]) => v));
    const bottom = Math.min(0, ...points.map(([, v]) => v));   // below 0 when a letter has a tail (g, y)
    const tall = top - bottom;
    // At most 60% of the gap tall, and centred in it, so the cord has room above and below to turn smoothly.
    // Long phrases may use up to 86% of the width, so they stay readable on phones.
    const size = lettering
      ? Math.min(2.1, (s.width - 2 * (s.center + s.amp + 22)) / width, gap * 0.55 / tall)
      : Math.min(s.letter * doodle, (s.width * (width > 12 ? 0.92 : 0.7)) / width, (gap * 0.6) / tall);
    const left = s.width / 2 - (width * size) / 2;
    const base = (y0 + y1 + (top + bottom) * size) / 2;
    let ink = through(points.map(([u, v]) => [left + u * size, base - v * size]));
    if (dir < 0) ink = ink.reverse();
    const start = ink[0], end = ink[ink.length - 1];
    // Long handles on both curves, so the turns in and out of the word are wide arcs, never a point.
    const reachIn = Math.abs(start[0] - x0) * 0.5, reachOut = Math.abs(x1 - end[0]) * 0.5;
    const lead = cubic([x0, y0], [x0, start[1]], [start[0] - dir * reachIn, start[1]], start);
    const tail = cubic(end, [end[0] + dir * reachOut, end[1]], [x1, end[1]], [x1, y1]);
    return [...lead, ...ink.slice(1), ...tail.slice(1)];
  }

  const sideX = (side, s) => (side ? s.width - s.center : s.center);
  const innerX = (side, s) => sideX(side, s) + (side ? -s.amp : s.amp);

  // One side of the page: an even number of bends, so it starts and ends at the inner bend.
  function run(side, y0, y1, s) {
    const out = side ? 1 : -1;
    const cx = sideX(side, s);
    const drop = s.loop ? Math.PI * 2 * s.loop * LOOP_DRIFT : 0;
    const looped = drop > 0 && y1 - y0 > drop + 2 * s.half;
    const room = y1 - y0 - (looped ? drop : 0);
    const bends = Math.max(2, 2 * Math.round(room / (2 * s.half)));
    const half = room / bends;
    if (!looped) return [{ pts: wave(cx, out, s.amp, y0, y1, 0, half), y0, y1, grow: 0 }];
    const mid = (bends / 2) % 2 ? bends / 2 : bends / 2 - 1;   // an outer bend near the middle
    const yl = y0 + mid * half;
    return [
      { pts: wave(cx, out, s.amp, y0, yl, 0, half), y0, y1: yl, grow: 0 },
      { pts: curl(cx + out * s.amp, yl, out, s.loop), y0: yl, y1: yl + drop, grow: LOOP_SCROLL },
      { pts: wave(cx, out, s.amp, yl + drop, y1, mid, half), y0: yl + drop, y1, grow: 0 },
    ];
  }

  function build(m, s) {
    const segs = [];
    let side = 0, y = -10;   // starts just above the page, on the left
    m.crossings.forEach(({ id, word, light, y: line, band: gap }) => {
      const teaser = lettering ? word : window.cordWords && (word || TEASERS[id]);
      // Around a word the cord leaves the margin earlier and rejoins it later (out in the margin, not over
      // text), so it has the height to turn in and out of the word in wide, smooth arcs.
      const band = teaser ? Math.max(gap, WORD_TURN) : gap;
      const room = Math.min(2 * s.half, 120);   // shortest run between crossings (the bends squeeze to fit)
      if (line - band < y + room || line + band > m.end - (light ? 45 : room)) return;
      segs.push(...run(side, y, line - band, s));
      const ends = [innerX(side, s), line - band, innerX(1 - side, s), line + band];
      segs.push(teaser
        ? { pts: teaserSweep(...ends, teaser, s, 2 * gap), y0: line - band, y1: line + band, grow: TEASER_SCROLL, word: true, light }
        : { pts: sweep(...ends), y0: line - band, y1: line + band, grow: SWEEP_SCROLL });
      side = 1 - side;
      y = line + band;
    });
    segs.push(...run(side, y, m.end, s));
    return segs;
  }

  // ---------- scroll position <-> distance along the cord ----------
  // Sweeps and loops borrow a little scroll from the runs next to them, so the mouse never races.
  function scrollRanges(segs) {
    segs.forEach((seg) => { seg.qa = seg.y0; seg.qb = seg.y1; });
    segs.forEach((seg, i) => {
      if (!seg.grow) return;
      const prev = segs[i - 1], next = segs[i + 1];
      const g = Math.min(seg.grow, prev ? 0.35 * (prev.y1 - prev.y0) : 0, next ? 0.35 * (next.y1 - next.y0) : 0);
      seg.qa = seg.y0 - g; seg.qb = seg.y1 + g;
      if (prev) prev.qb = seg.qa;
      if (next) next.qa = seg.qb;
    });
  }

  function index(segs) {
    scrollRanges(segs);
    const X = [], Y = [], L = [], Q = [];
    let total = 0;
    segs.forEach((seg, si) => {
      const lens = [0];
      for (let i = 1; i < seg.pts.length; i++) {
        lens.push(lens[i - 1] + Math.hypot(seg.pts[i][0] - seg.pts[i - 1][0], seg.pts[i][1] - seg.pts[i - 1][1]));
      }
      seg.len = lens[lens.length - 1];
      seg.start = total;
      seg.pts.forEach(([x, y], i) => {
        if (si > 0 && i === 0) return;   // shared with the end of the previous piece
        X.push(x); Y.push(y); L.push(total + lens[i]);
        Q.push(seg.qa + ((seg.qb - seg.qa) * lens[i]) / (seg.len || 1));
      });
      total += seg.len;
    });
    return { X, Y, L, Q, total };
  }

  // last index whose value is <= v, in an increasing list
  function below(list, v) {
    let lo = 0, hi = list.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (list[mid] <= v) lo = mid; else hi = mid;
    }
    return lo;
  }

  // ---------- drawing ----------
  const f1 = (v) => v.toFixed(1);
  // Catmull-Rom through the points, written as smooth curves.
  function smooth(pts) {
    const p = (i) => pts[clamp(i, 0, pts.length - 1)];
    let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
      d += `C${f1(b[0] + (c[0] - a[0]) / 6)},${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)},${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])},${f1(c[1])}`;
    }
    return d;
  }

  let track = null, shown = 0, goal = 0, raf = 0, last = 0;

  function goalFromScroll() {
    const { Q } = track;
    // Near the bottom the mouse drops from 60% of the screen to the very bottom, so it still reaches
    // the end of the cord (and anything written there) when the page can't scroll any further.
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (lettering && maxScroll > 0) {
      // Spread the last hint across the final viewport, even with a tall mobile toolbar.
      const start = Math.max(0, maxScroll - innerHeight);
      const progress = clamp((scrollY - start) / (maxScroll - start), 0, 1);
      const target = scrollY + innerHeight * MOUSE_AT;
      const end = maxScroll + innerHeight * MOUSE_AT;
      return distanceAt(target + progress * (Q[Q.length - 1] - end));
    }
    const near = innerHeight * 0.6;
    const t = clamp((scrollY - (maxScroll - near)) / near, 0, 1);
    const q = scrollY + innerHeight * (MOUSE_AT + (1 - MOUSE_AT) * t * t);
    return distanceAt(q);
  }

  function distanceAt(q) {
    const { Q, L, total } = track;
    if (q <= Q[0]) return 0;
    if (q >= Q[Q.length - 1]) return total;
    const i = below(Q, q);
    return L[i] + ((L[i + 1] - L[i]) * (q - Q[i])) / (Q[i + 1] - Q[i] || 1);
  }

  function pointAt(len) {
    const { X, Y, L } = track;
    const i = Math.min(below(L, len), L.length - 2);
    const f = clamp((len - L[i]) / (L[i + 1] - L[i] || 1), 0, 1);
    return [X[i] + (X[i + 1] - X[i]) * f, Y[i] + (Y[i + 1] - Y[i]) * f];
  }

  function paint(len) {
    const [x, y] = pointAt(len);
    const [bx, by] = pointAt(Math.max(0, len - 8));
    const [ax, ay] = pointAt(Math.min(track.total, len + 8));
    const writing = lettering && track.segs.find(seg => seg.word && len >= seg.start && len <= seg.start + seg.len);
    // Keep the mouse facing along the phrase through tight loops and retraced stems.
    let dx = ax - bx, dy = ay - by, scale = track.scale;
    if (writing) {
      const edge = Math.min(len - writing.start, writing.start + writing.len - len);
      const blend = clamp((edge - 35) / 55, 0, 1);
      const dir = Math.sign(writing.pts.at(-1)[0] - writing.pts[0][0]);
      dx += dir * 22 * blend;
      scale *= 1 - 0.35 * blend;
    }
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    mouse.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${angle.toFixed(1)}) scale(${scale})`);
    track.segs.forEach((seg) => {
      const shownPart = clamp((len - seg.start) / (seg.len || 1), 0, 1);
      if (shownPart === seg.shown) return;
      seg.shown = shownPart;
      seg.el.setAttribute('visibility', shownPart > 0 ? 'visible' : 'hidden');
      seg.el.setAttribute('stroke-dashoffset', (1 - shownPart).toFixed(4));
    });
  }

  function tick(now) {
    raf = 0;
    const dt = Math.min(64, now - (last || now));
    last = now;
    shown += (goal - shown) * (1 - Math.exp(-dt / EASE_MS));
    if (Math.abs(goal - shown) < 0.3) shown = goal;
    paint(shown);
    if (shown !== goal) raf = requestAnimationFrame(tick);
    else last = 0;
  }

  function render() {
    const m = measure();
    const s = sizes(m.width, m.gutter);
    const segs = build(m, s);
    track = { ...index(segs), segs, scale: s.scale };
    const height = Math.ceil(m.end + 60);
    svg.setAttribute('width', m.width);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${m.width} ${height}`);
    lines.replaceChildren(...segs.map((seg) => {
      seg.el = make('path', { d: smooth(seg.pts), pathLength: 1, 'stroke-dasharray': '1 1', ...(seg.word && { class: seg.light ? 'word light' : 'word' }) });
      return seg.el;
    }));
    shown = goal = reduce ? track.total : goalFromScroll();
    paint(shown);
  }

  const wake = () => {
    if (!track) return;
    goal = goalFromScroll();
    if (!raf) raf = requestAnimationFrame(tick);
  };
  let timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(render, 150); };

  render();
  // Rebuild when the page changes size: window resized, fonts loaded, an FAQ answer opened.
  // Skills rows change height immediately. Update the cord before the same
  // frame paints, but still debounce continuous window-width changes.
  let bodyWidth = document.body.offsetWidth;
  new ResizeObserver(() => {
    const width = document.body.offsetWidth;
    if (lettering && width === bodyWidth) {
      clearTimeout(timer);
      render();
    } else {
      bodyWidth = width;
      later();
    }
  }).observe(document.body);
  if (lettering && !reduce) addEventListener('resize', wake, { passive: true });
  if (!reduce) addEventListener('scroll', wake, { passive: true });
})();
