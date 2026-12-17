const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- showreel sound (unchanged) ---------- */
const reel = document.getElementById("reel");
const sound = document.getElementById("sound");
const films = [...document.querySelectorAll(".film video")];
let touched = false; // the pulse only invites the first tap

function show() {
  sound.textContent = !reel.muted ? "Mute" : reel.paused ? "Play" : "Tap for sound";
  sound.setAttribute("aria-pressed", String(!reel.muted));
  sound.classList.toggle("pulse", reel.muted && !touched);
}

// Only one video makes sound at a time: the showreel's sound pauses the films,
// and playing a film mutes the showreel (it keeps playing silently) and pauses the other films.
function unmute() {
  films.forEach((f) => f.pause());
  reel.muted = false;
  reel.play().catch(() => { reel.muted = true; show(); });
  show();
}

// Sound only ever comes from the button. The reel starts muted (browsers allow that),
// except for visitors who asked for reduced motion; they get a "Play" button instead.
// Low Power Mode on iPhone blocks even muted autoplay, so a failed play also shows "Play".
reel.addEventListener("play", show);
reel.addEventListener("pause", show);
if (!reduceMotion) reel.play().catch(show);
show();

films.forEach((film) => film.addEventListener("play", () => {
  films.forEach((f) => { if (f !== film) f.pause(); });
  if (!reel.muted) { reel.muted = true; show(); }
}));

sound.addEventListener("click", () => {
  touched = true;
  if (reel.muted) unmute();
  else { reel.muted = true; show(); }
});

// Opti case: the filmstrip swaps for the real player on "Watch the film".
const optiPlay = document.getElementById("opti-play");
if (optiPlay) optiPlay.addEventListener("click", () => {
  const strip = document.getElementById("opti-strip");
  const wrap = document.getElementById("opti-film");
  const video = wrap.querySelector("video");
  strip.hidden = true;
  wrap.hidden = false;
  optiPlay.hidden = true;
  video.play().catch(() => {});
  video.focus();
});

// Clips case: muted loops that only play while on screen (saves data on phones).
// Reduced-motion visitors keep the still posters.
const clips = [...document.querySelectorAll(".clip video")];
if (clips.length && "IntersectionObserver" in window && !reduceMotion) {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) e.target.play().catch(() => {});
    else e.target.pause();
  }), { threshold: 0.4 });
  clips.forEach((c) => seen.observe(c));
}

/* ---------- case pop-ups ---------- */
// Each work card opens its case in a <dialog>. Esc, the × button or a tap outside closes it,
// and closing pauses any video inside so sound never keeps playing behind the page.
document.querySelectorAll(".card[data-case]").forEach((card) => {
  const dialog = document.getElementById(card.dataset.case);
  if (!dialog || typeof dialog.showModal !== "function") return;
  card.addEventListener("click", () => {
    dialog.showModal();
    document.body.classList.add("dialog-open");
  });
});
document.querySelectorAll(".case-dialog").forEach((dialog) => {
  dialog.addEventListener("close", () => {
    dialog.querySelectorAll("video").forEach((v) => v.pause());
    document.body.classList.remove("dialog-open");
  });
  // A click on the dialog element itself (not its content) is a click on the backdrop.
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
});

/* ---------- scroll story: reveals + paper plane ---------- */
// Everything below is decoration. Without JS, or with reduced motion, the page is fully visible
// and no plane is drawn (the CSS only hides/animates things under .js-motion).
if (!reduceMotion) startFlight();

function startFlight() {
  document.documentElement.classList.add("js-motion");

  // About text lights up word by word as it scrolls past.
  const reveal = document.getElementById("reveal");
  reveal.innerHTML = reveal.textContent.trim().split(/\s+/).map((w) => `<span class="r">${w}</span>`).join(" ");
  const words = [...reveal.querySelectorAll(".r")];

  const stops = [...document.querySelectorAll(".stop")];
  const svg = document.getElementById("flight");
  const ahead = svg.querySelector(".ahead");
  const trail = svg.querySelector(".trail");
  const plane = document.getElementById("plane");
  let length = 0;
  let samples = []; // [pathLength, y] pairs, so the plane can find "the point at this height" quickly

  function pagePos(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
  }

  // Waypoints: the N in the name → right of the about text → down the right margin past the cards
  // → through each experience dot → the landing strip. Smoothed into one curve.
  function buildPath() {
    // Collapse the drawing first: it sits inside the page, so its old height would stop
    // the page from ever measuring shorter (blank space at the bottom after a resize).
    svg.setAttribute("height", 0);
    const W = document.documentElement.clientWidth;
    const H = document.documentElement.scrollHeight;
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    const mobile = W < 720;
    const n = pagePos(document.getElementById("plane-home"));
    const about = pagePos(document.getElementById("about"));
    const work = pagePos(document.getElementById("work"));
    const pad = pagePos(document.getElementById("pad"));
    const workPad = parseFloat(getComputedStyle(document.getElementById("work")).paddingRight) || 20;
    const margin = (work.x + work.w - workPad + W) / 2; // halfway between the cards' edge and the window edge

    const pts = [[n.x + n.w * 0.7, n.y + n.h * 0.08]];
    pts.push([mobile ? W - 14 : W * 0.86, about.y + about.h * 0.12]);
    pts.push([mobile ? W - 14 : Math.max(margin, W * 0.86), about.y + about.h * 0.8]);
    pts.push([margin, work.y + 60]);
    pts.push([margin, work.y + work.h - 120]);
    pts.push([W * 0.5, work.y + work.h - 10]);
    stops.forEach((s) => {
      const d = pagePos(s.querySelector(".dot"));
      pts.push([d.x + d.w / 2, d.y + d.h / 2]);
    });
    // Into the night down the right edge, clear of the big heading, then onto the landing strip.
    const contact = pagePos(document.getElementById("contact"));
    const edge = mobile ? W - 14 : W * 0.9;
    pts.push([edge, contact.y + 60]);
    pts.push([edge, pad.y - 30]);
    pts.push([mobile ? W * 0.7 : W * 0.75, pad.y + pad.h - 16]);

    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
    }
    ahead.setAttribute("d", d);
    trail.setAttribute("d", d);
    length = ahead.getTotalLength();
    samples = [];
    for (let l = 0; l <= length; l += 4) samples.push([l, ahead.getPointAtLength(l).y]);
    update();
  }

  // The plane sits where the path crosses the middle of the screen; the solid trail ends at the plane.
  function update() {
    if (!length) return;
    const vh = innerHeight;
    // In the last screen of scrolling the aim point slides from mid-screen to the bottom,
    // so the plane reaches the landing strip even though the page can't scroll further.
    const maxScroll = document.documentElement.scrollHeight - vh;
    const nearEnd = Math.min(1, Math.max(0, (scrollY - (maxScroll - vh)) / vh));
    const target = scrollY + vh * (0.5 + 0.5 * nearEnd);
    let at = 0;
    if (scrollY > 4) for (const [l, y] of samples) if (y <= target) at = l;
    const p = ahead.getPointAtLength(at);
    const q = ahead.getPointAtLength(Math.min(length, at + 6));
    const landed = at >= length - 4;
    const angle = landed ? -25 : Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    const size = plane.getBoundingClientRect().width || 46;
    plane.style.transform = `translate(${p.x - size / 2}px, ${p.y - size / 2}px) rotate(${angle + 25}deg)`;
    trail.style.strokeDasharray = `${at} ${length}`;

    const box = reveal.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (vh * 0.85 - box.top) / (box.height + vh * 0.35)));
    words.forEach((w, i) => w.classList.toggle("on", i < progress * words.length));
    stops.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.8) s.classList.add("on"); });
  }

  // One pending frame per job, so a scroll update never swallows a rebuild.
  const queued = new Set();
  function queue(fn) {
    if (queued.has(fn)) return;
    queued.add(fn);
    requestAnimationFrame(() => { queued.delete(fn); fn(); });
  }
  addEventListener("scroll", () => queue(update), { passive: true });
  // Rebuild whenever the page changes size: window resize, the web font arriving, images loading.
  if ("ResizeObserver" in window) new ResizeObserver(() => queue(buildPath)).observe(document.body);
  else addEventListener("resize", () => queue(buildPath));
  buildPath();
}
