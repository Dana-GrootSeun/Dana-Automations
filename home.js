// Home page only: glass slide-in menu and the stretchy highlight on the nav and tab bar.
(() => {
  const menu = document.getElementById('menu');
  const menuBtn = document.getElementById('menuBtn');
  menuBtn.addEventListener('click', () => menu.showModal());
  menu.addEventListener('click', (e) => {
    // backdrop, close button or a link
    if (e.target === menu || e.target.closest('a, button')) menu.close();
  });

  const groups = [document.querySelector('nav .links'), document.querySelector('.tabbar')].map((box) => {
    const blob = document.createElement('span');
    blob.className = 'blob';
    blob.setAttribute('aria-hidden', 'true');
    box.classList.add('stretch');
    box.prepend(blob);
    const links = [...box.querySelectorAll('a[href^="#"]')];
    let current = null;
    const move = (link) => {
      if (link === current) return;
      current = link;
      links.forEach((a) => { a.classList.toggle('current', a === link); a.classList.remove('lens'); });
      blob.classList.toggle('on', Boolean(link && link.offsetWidth));
      if (!link || !link.offsetWidth) return;
      const left = link.offsetLeft;
      blob.classList.toggle('back', left < parseFloat(blob.style.left || 0));
      blob.style.left = `${left}px`;
      blob.style.right = `${box.clientWidth - left - link.offsetWidth}px`;
      requestAnimationFrame(() => blob.classList.add('ready'));
    };
    const redo = () => { const link = current; current = null; blob.classList.remove('ready'); move(link); };
    return { box, blob, links, move, redo };
  });

  let held = false;
  const sections = ['top', 'work', 'videos', 'services', 'contact'];
  const onScroll = () => {
    if (held) return;
    const line = window.innerHeight * 0.4;
    const id = sections.filter((s) => document.getElementById(s).getBoundingClientRect().top <= line).pop();
    groups.forEach((g) => g.move(g.links.find((a) => a.hash === `#${id}`) || null));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { groups.forEach((g) => g.redo()); onScroll(); });
  document.fonts.ready.then(() => { groups.forEach((g) => g.redo()); onScroll(); });

  // Tab bar: the lens follows the thumb, lifting the finger opens that section.
  const bar = groups[1];
  const under = (e) => bar.links.find((a) => {
    const r = a.getBoundingClientRect();
    return e.clientX >= r.left && e.clientX <= r.right;
  });
  const lens = (e) => {
    const link = under(e);
    if (!link) return;
    bar.move(link);
    link.classList.add('lens');
  };
  const release = () => {
    held = false;
    bar.blob.classList.remove('press');
    bar.links.forEach((a) => a.classList.remove('lens'));
  };
  bar.box.addEventListener('pointerdown', (e) => {
    held = true;
    bar.box.setPointerCapture(e.pointerId);
    bar.blob.classList.add('press');
    lens(e);
  });
  bar.box.addEventListener('pointermove', (e) => { if (held) lens(e); });
  bar.box.addEventListener('pointerup', (e) => {
    const link = under(e);
    release();
    if (link) document.getElementById(link.hash.slice(1)).scrollIntoView();
  });
  bar.box.addEventListener('pointercancel', release);
})();

// Mission map: the trail fills in as you scroll and each stop lights up when the fill reaches it.
// The fill eases towards the scroll position each frame (a soft spring), so it never jumps.
(() => {
  const trail = document.querySelector('.trail');
  if (!trail) return;
  const fill = trail.querySelector('.fill');
  const stops = [...trail.querySelectorAll('.cp')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shown = 0, target = 0, frame = 0, near = false;

  const measure = () => {
    const box = trail.getBoundingClientRect();
    const top = box.top + 24, height = box.height - 70;   // same box as the dashed line
    target = Math.min(1, Math.max(0, (innerHeight * 0.62 - top) / height));
  };
  const paint = () => {
    fill.style.transform = `scaleY(${shown.toFixed(4)})`;
    const tip = 24 + shown * (trail.offsetHeight - 70);
    stops.forEach((stop) => stop.classList.toggle('lit', stop.offsetTop + 36 <= tip + 1));
    trail.classList.toggle('done', shown > 0.995);
  };
  const step = () => {
    frame = 0;
    shown += (target - shown) * (reduce ? 1 : 0.16);
    if (Math.abs(target - shown) < 0.0005) shown = target;
    paint();
    if (shown !== target) frame = requestAnimationFrame(step);
  };
  const wake = () => { if (!near) return; measure(); if (!frame) frame = requestAnimationFrame(step); };

  new IntersectionObserver(([e]) => { near = e.isIntersecting; wake(); }, { rootMargin: '200px 0px' }).observe(trail);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);

  // Rows slide open (240 ms) and close a little faster (180 ms).
  const ease = 'cubic-bezier(0.23, 1, 0.32, 1)';
  stops.forEach((stop) => {
    const body = stop.querySelector('.cpb');
    stop.querySelector('summary').addEventListener('click', (event) => {
      if (reduce) return;
      event.preventDefault();
      body.getAnimations().forEach((a) => a.cancel());
      const from = stop.open ? body.offsetHeight : 0;
      if (!stop.open) {
        stop.open = true;
        body.animate([{ height: `${from}px`, opacity: 0 }, { height: `${body.scrollHeight}px`, opacity: 1 }], { duration: 240, easing: ease });
      } else {
        const close = body.animate([{ height: `${from}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 180, easing: ease });
        close.onfinish = () => { stop.open = false; };
      }
      wake();
    });
  });
})();

// Clouds rise very slowly as you scroll. They wrap round off screen, so they never run out.
(() => {
  const sky = document.querySelector('.sky');
  const clouds = [...sky.querySelectorAll('.cl')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const PAD = 200;
  let frame = 0;
  const place = () => {
    frame = 0;
    const range = sky.clientHeight + PAD * 2;
    clouds.forEach((cloud) => {
      const base = cloud.offsetTop;
      const y = (((base + PAD - scrollY * cloud.dataset.speed) % range) + range) % range - PAD;
      cloud.style.translate = `0 ${(y - base).toFixed(1)}px`;
    });
  };
  addEventListener('scroll', () => { if (!frame) frame = requestAnimationFrame(place); }, { passive: true });
  addEventListener('resize', place);
  place();
})();
