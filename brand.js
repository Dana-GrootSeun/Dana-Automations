// Side Mission Studio logo: builds the animated hero badge and rotates the mouse-cord colour.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const CORD_COLOURS = ['teal', 'clay', 'jacaranda'];
  const COLOUR_EVERY_MS = 7000;
  const INTRO_MS = 5000;
  const FONT_SIZE = 112;
  const LETTER_GAP = 1;
  // Width of each letter in Outfit Bold at 112px, measured once from assets/fonts/outfit.woff2.
  // Fixed numbers instead of measuring in the browser: iPhone Safari measured the letters while it
  // was still using its stand-in font, so the gaps came out too small and letters overlapped.
  // Changing the words or FONT_SIZE? Re-measure with getComputedTextLength() in desktop Chrome.
  const ADVANCE = { S: 65.3, i: 29.2, d: 66.6, e: 61.4, M: 96.1, s: 51.3, o: 64.5, n: 64.1, t: 44.7, u: 60.4 };
  const CENTER_X = 300;
  const LINES = [
    { word: 'Side', baseline: 250, className: 'write', indexStart: 0 },
    { word: 'Mission', baseline: 365, className: 'write', indexStart: 4 },
    { word: 'Studio', baseline: 480, className: 'bounce', indexStart: 0 },
  ];

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const svg = document.getElementById('smLogo');

  // Cord colour: Atlantic Teal -> Cape Clay -> Jacaranda, round and round.
  let colourIndex = 0;
  function nextColour() {
    if (document.hidden) return;
    colourIndex = (colourIndex + 1) % CORD_COLOURS.length;
    root.dataset.cord = CORD_COLOURS[colourIndex];
    nudgeMouse();
  }

  // Pause looping animations while their section is off screen (saves battery and keeps
  // scrolling smooth on phones). styles.css/theme.css/brand.css pause anything inside .offscreen.
  if ('IntersectionObserver' in window) {
    const loopers = document.querySelectorAll('.hero-logo, .projects, .marquee-wrap, .contact');
    const watcher = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('offscreen', !e.isIntersecting));
    }, { rootMargin: '100px 0px' });
    loopers.forEach((el) => watcher.observe(el));
  }

  if (!svg) {
    setInterval(nextColour, COLOUR_EVERY_MS);
    return;
  }
  const cable = svg.querySelector('.cable');
  const mouse = svg.querySelector('.mouse');
  let introTimer;

  // One <text> per letter, line centred, so each letter can animate on its own.
  function buildLine(group, { word, baseline, className, indexStart }) {
    const letters = [...word].map((ch, i) => {
      const t = document.createElementNS(NS, 'text');
      t.textContent = ch;
      t.setAttribute('font-size', FONT_SIZE);
      t.setAttribute('y', baseline);
      t.setAttribute('class', className);
      t.style.setProperty('--i', indexStart + i);
      group.appendChild(t);
      return t;
    });
    const widths = letters.map((t) => ADVANCE[t.textContent] ?? t.getComputedTextLength());
    const total = widths.reduce((a, b) => a + b, 0) + LETTER_GAP * (letters.length - 1);
    let cursor = CENTER_X - total / 2;
    letters.forEach((t, i) => {
      t.setAttribute('x', cursor);
      // bounce pivot: bottom centre of this letter, in the logo's own units
      t.style.transformOrigin = `${cursor + widths[i] / 2}px ${baseline}px`;
      cursor += widths[i] + LETTER_GAP;
    });
  }

  function playIntro() {
    if (reducedMotion.matches) return;
    clearTimeout(introTimer);
    svg.classList.remove('play');
    void svg.getBoundingClientRect(); // restart the CSS animations
    svg.classList.add('play');
    introTimer = setTimeout(() => svg.classList.remove('play'), INTRO_MS);
  }

  function nudgeMouse() {
    if (reducedMotion.matches || svg.classList.contains('play')) return;
    mouse.classList.remove('nudge');
    void mouse.getBoundingClientRect();
    mouse.classList.add('nudge');
  }

  function setUp() {
    // Swap the plain fallback words (shown if JS or the font fails) for per-letter text.
    svg.querySelectorAll('.fallback').forEach((el) => el.remove());
    const group = svg.querySelector('.letters');
    LINES.forEach((line) => buildLine(group, line));
    cable.style.setProperty('--len', Math.ceil(cable.getTotalLength()));
    svg.addEventListener('click', playIntro);

    // The badge sits below the fold, so hold the intro until it scrolls into view.
    const stage = svg.closest('.hero-logo');
    if (reducedMotion.matches || !('IntersectionObserver' in window)) return;
    stage.classList.add('wait');
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      stage.classList.remove('wait');
      stage.classList.add('go');
      playIntro();
    }, { threshold: 0.35 });
    io.observe(svg);
  }

  document.fonts.load(`700 ${FONT_SIZE}px "Outfit Logo"`)
    .then(setUp)
    .catch(() => { /* keep the fallback words; the logo still reads correctly */ });
  setInterval(nextColour, COLOUR_EVERY_MS);
})();
