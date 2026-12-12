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

// The little mouse climbs the trail as you scroll through the steps.
(() => {
  const trail = document.querySelector('.trail');
  const climber = trail.querySelector('.climber');
  const climb = () => {
    const box = trail.getBoundingClientRect();
    const done = Math.min(1, Math.max(0, (window.innerHeight * 0.7 - box.top) / box.height));
    climber.style.top = `${24 + done * (box.height - 80)}px`;
  };
  window.addEventListener('scroll', climb, { passive: true });
  window.addEventListener('resize', climb);
  climb();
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
