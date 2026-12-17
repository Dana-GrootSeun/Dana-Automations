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

/* ---------- scroll story: reveals ---------- */
// The logo's mouse and its cord, which writes words between the sections, come from /cord-trail.js.
// Everything below is decoration. Without JS, or with reduced motion, the page is fully visible
// (the CSS only hides/animates things under .js-motion).
if (!reduceMotion) startReveals();

function startReveals() {
  document.documentElement.classList.add("js-motion");

  // About text lights up word by word as it scrolls past.
  const reveal = document.getElementById("reveal");
  reveal.innerHTML = reveal.textContent.trim().split(/\s+/).map((w) => `<span class="r">${w}</span>`).join(" ");
  const words = [...reveal.querySelectorAll(".r")];
  const stops = [...document.querySelectorAll(".stop")];

  function update() {
    const vh = innerHeight;
    const box = reveal.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (vh * 0.85 - box.top) / (box.height + vh * 0.35)));
    words.forEach((w, i) => w.classList.toggle("on", i < progress * words.length));
    stops.forEach((s) => { if (s.getBoundingClientRect().top < vh * 0.8) s.classList.add("on"); });
  }

  // At most one update per frame while scrolling.
  let pending = false;
  addEventListener("scroll", () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; update(); });
  }, { passive: true });
  update();
}
