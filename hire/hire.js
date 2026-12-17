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
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) reel.play().catch(show);
show();

films.forEach((film) => film.addEventListener("play", () => {
  films.forEach((f) => { if (f !== film) f.pause(); });
  if (!reel.muted) { reel.muted = true; show(); }
}));

// Opti banner: the filmstrip swaps for the real player on "Watch the film".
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

// Clips banner: muted loops that only play while on screen (saves data on phones).
// Reduced-motion visitors keep the still posters.
const clips = [...document.querySelectorAll(".clip video")];
if (clips.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) e.target.play().catch(() => {});
    else e.target.pause();
  }), { threshold: 0.4 });
  clips.forEach((c) => seen.observe(c));
}

sound.addEventListener("click", () => {
  touched = true;
  if (reel.muted) unmute();
  else { reel.muted = true; show(); }
});

// Floating WhatsApp button steps aside while the page's own contact buttons are on screen,
// so it never sits on top of them (it covered "WhatsApp" and "Download CV" on phones).
const waFloat = document.querySelector(".wa-float");
const contactRows = [...document.querySelectorAll(".actions")];
if (waFloat && contactRows.length && "IntersectionObserver" in window) {
  const visible = new Set();
  const watch = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    waFloat.classList.toggle("away", visible.size > 0);
  });
  contactRows.forEach((row) => watch.observe(row));
}
