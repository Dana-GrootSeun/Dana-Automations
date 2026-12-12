// Home page: the logo's computer mouse follows you down the page, trailing its cord.
// The cord squiggles down one side with evenly spaced bends and one loop, then sweeps across
// in the empty gap between two sections and carries on down the other side. It never sits
// behind the centred text. Undo: remove this <script> tag and the "cord trail" block in home.css.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const MOUSE_AT = 0.6;        // the mouse rides 60% of the way down the screen
  const SWEEP_SCROLL = 140;    // extra scroll given to each sweep, so the mouse glides across
  const LOOP_SCROLL = 50;      // and to each loop
  const EASE_MS = 110;         // how softly the mouse catches up with the scroll
  const STEP = 6;              // px between the points the cord is built from
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const pageTop = (el) => el.getBoundingClientRect().top + scrollY;
  const sky = document.querySelector('.sky');
  const wrap = document.querySelector('main .wrap');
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

  // ---------- where the cord may go ----------
  function measure() {
    const width = document.documentElement.clientWidth;
    const gutter = Math.max(12, wrap.getBoundingClientRect().left + parseFloat(getComputedStyle(wrap).paddingLeft));
    const sections = [...document.querySelectorAll('main > section')];
    // crossings happen in the padding between sections, where there is no text
    const crossings = sections.map((s) => ({ y: pageTop(s), band: parseFloat(getComputedStyle(s).paddingTop) * 0.8 }));
    const last = sections[sections.length - 1];
    return { width, gutter, crossings, end: pageTop(last) + last.offsetHeight * 0.6 };
  }

  // Everything scales with the empty space beside the content (wide on desktop, 20px on phones).
  function sizes(width, gutter) {
    const center = gutter / 2;
    const amp = clamp(gutter * 0.2, 5, 40);
    const loop = Math.min(26, (center - amp - 6) / 2);
    return {
      width, center, amp,
      half: Math.max(34, amp * 1.45),         // distance from one bend to the next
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
    const k = r * 0.45;
    return Array.from({ length: 49 }, (_, i) => {
      const t = (Math.PI * 2 * i) / 48;
      return [x + out * r * (1 - Math.cos(t)), y + k * t + r * Math.sin(t)];
    });
  }

  // A smooth S across the page; starts and ends heading straight down.
  function sweep(x0, y0, x1, y1) {
    const c = (y1 - y0) * 0.75;
    const n = Math.ceil((Math.abs(x1 - x0) + (y1 - y0)) / STEP);
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      return [(w[0] + w[1]) * x0 + (w[2] + w[3]) * x1, w[0] * y0 + w[1] * (y0 + c) + w[2] * (y1 - c) + w[3] * y1];
    });
  }

  const sideX = (side, s) => (side ? s.width - s.center : s.center);
  const innerX = (side, s) => sideX(side, s) + (side ? -s.amp : s.amp);

  // One side of the page: an even number of bends, so it starts and ends at the inner bend.
  function run(side, y0, y1, s) {
    const out = side ? 1 : -1;
    const cx = sideX(side, s);
    const drop = s.loop ? Math.PI * 2 * s.loop * 0.45 : 0;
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
    m.crossings.forEach(({ y: line, band }) => {
      if (line - band < y + 2 * s.half || line + band > m.end - 2 * s.half) return;
      segs.push(...run(side, y, line - band, s));
      segs.push({ pts: sweep(innerX(side, s), line - band, innerX(1 - side, s), line + band), y0: line - band, y1: line + band, grow: SWEEP_SCROLL });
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
    const { Q, L, total } = track;
    const q = scrollY + innerHeight * MOUSE_AT;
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
    const angle = (Math.atan2(ay - by, ax - bx) * 180) / Math.PI;
    mouse.setAttribute('transform', `translate(${f1(x)} ${f1(y)}) rotate(${angle.toFixed(1)}) scale(${track.scale})`);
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
      seg.el = make('path', { d: smooth(seg.pts), pathLength: 1, 'stroke-dasharray': '1 1' });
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
  new ResizeObserver(later).observe(document.body);
  if (!reduce) addEventListener('scroll', wake, { passive: true });
})();
