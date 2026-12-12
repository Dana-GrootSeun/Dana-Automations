gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, Draggable, InertiaPlugin, Physics2DPlugin, Flip);
ScrollTrigger.config({ ignoreMobileResize: true });
const $ = id => document.getElementById(id);
const rand = gsap.utils.random;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// looping animations only run while their section is on screen
function whenVisible(section, anims) {
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top',
    onToggle: s => anims.forEach(a => (s.isActive && !calm ? a.play() : a.pause())) });
}

// intro: the second line keeps changing font
gsap.from('#intro > :not(.tag)', { y: 30, autoAlpha: 0, duration: .8, ease: 'power3.out', stagger: .12 });
const looks = [
  'font-family:Anton,sans-serif',
  'font-family:Bangers,cursive;letter-spacing:2px',
  'font-family:"Playfair Display",serif;font-style:italic;font-weight:500;text-transform:none',
  'font-family:VT323,monospace',
  'font-family:"Space Mono",monospace;font-weight:700',
  'font-family:Inter,sans-serif;font-weight:800;letter-spacing:-.05em;text-transform:none',
];
let look = 0;
if (!calm) gsap.delayedCall(1.2, function swap() {
  look = (look + 1) % looks.length;
  $('cycle').style.cssText = looks[look];
  gsap.delayedCall(.7, swap);
});

// 01 kinetic: letters crash in from 3D space, strips react to scroll speed
const loudChars = SplitText.create('#loud > span', { type: 'words,chars' }).chars;
gsap.set(loudChars, { transformPerspective: 600 });
const kinetic = gsap.timeline({ paused: true })
  .from(loudChars, { x: () => rand(-300, 300), y: () => rand(-400, 400), z: () => rand(200, 800), rotationX: () => rand(-180, 180), rotationY: () => rand(-180, 180), autoAlpha: 0, duration: .9, ease: 'back.out(1.6)', stagger: { each: .04, from: 'random' } })
  .fromTo('#loud', { x: 0 }, { x: 10, duration: .05, repeat: 7, yoyo: true, ease: 'none' });
ScrollTrigger.create({ trigger: '#kinetic', start: 'top 70%', end: 'bottom 30%', onEnter: () => kinetic.restart(), onEnterBack: () => kinetic.restart() });
$('replay').onclick = () => kinetic.restart();
loudChars.forEach(c => c.addEventListener('pointerenter', () =>
  gsap.fromTo(c, { y: 0, rotation: 0 }, { y: -26, rotation: rand(-20, 20), duration: .2, yoyo: true, repeat: 1, ease: 'power2.out' })));

const loops = gsap.utils.toArray('.track').map((t, i) =>
  gsap.fromTo(t, { xPercent: i ? -50 : 0 }, { xPercent: i ? 0 : -50, duration: 22, ease: 'none', repeat: -1, paused: true }));
let speed = 0;
const setSkew = gsap.quickSetter('.marquee', 'skewX', 'deg');
ScrollTrigger.create({ trigger: '#kinetic', start: 'top bottom', end: 'bottom top',
  onUpdate: s => { speed = gsap.utils.clamp(-8, 8, s.getVelocity() / 400); },
  onToggle: s => loops.forEach(l => (s.isActive && !calm ? l.play() : l.pause())) });
gsap.ticker.add(() => {
  speed *= .92;
  if (Math.abs(speed) < .001) speed = 0;
  loops.forEach(l => l.timeScale(1 + Math.abs(speed) * 2));
  setSkew(-speed * 2);
});

// 02 terminal: lines decode, progress bar fills, then a glitchy title
let bootTl;
const cursorTo = el => document.querySelectorAll('#term .ln').forEach(p => p.classList.toggle('on', p === el));
function boot() {
  if (bootTl) bootTl.kill();
  document.querySelectorAll('#term .ln').forEach(p => { p.textContent = ''; });
  gsap.set('.glitch', { autoAlpha: 0 });
  const tl = bootTl = gsap.timeline();
  document.querySelectorAll('#term .ln[data-text]').forEach(p =>
    tl.call(() => cursorTo(p)).to(p, { duration: .9, scrambleText: { text: p.dataset.text, chars: '01#$%&<>/', speed: .6 } }));
  const prog = { v: 0 };
  tl.call(() => cursorTo($('bar')))
    .to(prog, { v: 100, duration: 1.3, ease: 'power1.inOut', onUpdate: () => {
      const n = Math.round(prog.v / 5);
      $('bar').textContent = `[${'#'.repeat(n)}${'.'.repeat(20 - n)}] ${Math.round(prog.v)}%`;
    } })
    .call(() => cursorTo(null))
    .to('.glitch', { autoAlpha: 1, duration: .06, repeat: 5, yoyo: true, ease: 'steps(1)' })
    .set('.glitch', { autoAlpha: 1 });
}
ScrollTrigger.create({ trigger: '#term', start: 'top 60%', once: true, onEnter: boot });
$('rerun').onclick = boot;

// 03 stickers: drag, throw, tilt with speed, tidy up
const stickers = gsap.utils.toArray('.sticker');
stickers.forEach(s => { s.dataset.tilt = rand(-12, 12); });
gsap.fromTo(stickers, { scale: 0, rotation: 200 }, { scale: 1, rotation: (i, el) => +el.dataset.tilt, ease: 'elastic.out(1,.5)', duration: 1.2, stagger: .08, scrollTrigger: { trigger: '#wall', start: 'top 60%' } });
const drags = Draggable.create(stickers, { type: 'x,y', bounds: '#wall', inertia: true, edgeResistance: .7, zIndexBoost: true,
  onPress() { gsap.to(this.target, { scale: 1.15, boxShadow: '12px 14px 0 #000', duration: .15 }); },
  onDrag() { gsap.to(this.target, { rotation: gsap.utils.clamp(-35, 35, this.deltaX * 3), duration: .3 }); },
  onRelease() { gsap.to(this.target, { scale: 1, boxShadow: '6px 6px 0 #000', duration: .5, ease: 'elastic.out(1,.4)' }); },
  onThrowComplete() { gsap.to(this.target, { rotation: +this.target.dataset.tilt, duration: .6, ease: 'elastic.out(1,.5)' }); } });
$('tidy').onclick = () => gsap.to(stickers, { x: 0, y: 0, rotation: (i, el) => +el.dataset.tilt, duration: .8, ease: 'power3.inOut', stagger: .04, onComplete: () => drags.forEach(d => d.update()) });

// 04 comic: scrolling down slides the strip sideways, each panel pops in
const strip = $('strip');
const stripDistance = () => strip.scrollWidth - $('comic').offsetWidth;
const slide = gsap.to(strip, { x: () => -stripDistance(), ease: 'none',
  scrollTrigger: { trigger: '#comic', pin: true, scrub: .6, end: () => '+=' + stripDistance(), invalidateOnRefresh: true,
    onUpdate: s => gsap.set('.progress i', { scaleX: s.progress }) } });
const star = [...Array(24)].map((_, i) => {
  const a = i / 24 * Math.PI * 2, r = i % 2 ? 36 : 50;
  return `${50 + Math.cos(a) * r}% ${50 + Math.sin(a) * r}%`;
}).join(',');
document.querySelectorAll('.burst b').forEach(b => { b.style.clipPath = `polygon(${star})`; });
gsap.utils.toArray('.card.pop').forEach((card, i) => {
  gsap.timeline({ scrollTrigger: { trigger: card, containerAnimation: slide, start: 'left 85%', toggleActions: 'play none none reverse' } })
    .from(card, { rotation: i % 2 ? -14 : 14, scale: .7, duration: .5, ease: 'back.out(2)' })
    .from(card.querySelector('.burst'), { scale: 0, rotation: -120, duration: .6, ease: 'back.out(2.5)' }, '-=.25')
    .from(card.querySelector('.bubble'), { scale: 0, transformOrigin: '15% 100%', duration: .4, ease: 'back.out(3)' }, '-=.3');
});

// 05 liquid: gooey blobs drift and merge, one follows the pointer, taps drip
const goo = $('goo');
const gooW = () => goo.offsetWidth, gooH = () => goo.offsetHeight;
const blobs = gsap.utils.toArray('.blobs i:not(.me)');
gsap.set(blobs, { x: () => rand(.3, .7) * gooW(), y: () => rand(.3, .7) * gooH() });
const drift = blobs.map(b => gsap.to(b, { x: () => rand(.2, .8) * gooW(), y: () => rand(.25, .75) * gooH(), scale: () => rand(.6, 1.5), duration: rand(2.5, 4.5), ease: 'sine.inOut', repeat: -1, repeatRefresh: true, paused: true }));
const me = document.querySelector('.blobs .me');
gsap.set(me, { x: gooW() / 2, y: gooH() / 2 });
const meX = gsap.quickTo(me, 'x', { duration: .6, ease: 'power3' });
const meY = gsap.quickTo(me, 'y', { duration: .6, ease: 'power3' });
goo.addEventListener('pointermove', e => { const r = goo.getBoundingClientRect(); meX(e.clientX - r.left); meY(e.clientY - r.top); });
goo.addEventListener('click', e => {
  const r = goo.getBoundingClientRect(), drop = document.createElement('i');
  document.querySelector('.blobs').append(drop);
  gsap.set(drop, { x: e.clientX - r.left, y: e.clientY - r.top, scale: 0, background: gsap.utils.random(['#ff2bd6', '#2bfff2', '#ffe14d']) });
  gsap.timeline({ onComplete: () => drop.remove() })
    .to(drop, { scale: rand(.4, .8), duration: .3, ease: 'back.out(2)' })
    .to(drop, { y: '+=' + gooH(), duration: 1.4, ease: 'power2.in' })
    .to(drop, { scale: 0, duration: .4 }, '-=.4');
});
const wobble = gsap.to(SplitText.create('#melt', { type: 'chars' }).chars, { scaleY: 1.4, scaleX: .85, transformOrigin: '50% 100%', duration: .7, ease: 'sine.inOut', stagger: { each: .12, repeat: -1, yoyo: true }, paused: true });
whenVisible('#goo', [...drift, wobble]);

// 06 confetti with gravity, fired from the button
let launches = 0;
const shipChars = SplitText.create('#shipit', { type: 'chars' }).chars;
$('go').onclick = () => {
  const box = $('boom').getBoundingClientRect(), b = $('go').getBoundingClientRect();
  const cx = b.left + b.width / 2 - box.left, cy = b.top + b.height / 2 - box.top;
  gsap.fromTo('#go', { scale: .8 }, { scale: 1, duration: .8, ease: 'elastic.out(1,.3)' });
  gsap.fromTo(shipChars, { y: 0 }, { y: -30, duration: .2, yoyo: true, repeat: 1, ease: 'power2.out', stagger: .04 });
  for (let i = 0; i < (calm ? 30 : 120); i++) {
    const bit = document.createElement('i');
    bit.className = 'bit ' + gsap.utils.random(['', 'round', 'tri']);
    bit.style.background = gsap.utils.random(['#ff3d00', '#ffe14d', '#2b1bff', '#ff5fa2', '#fff']);
    $('boom').append(bit);
    gsap.set(bit, { x: cx, y: cy, scale: rand(.6, 1.3) });
    gsap.to(bit, { duration: rand(1.8, 3), rotation: rand(-900, 900), rotationX: rand(-900, 900), physics2D: { velocity: rand(350, 950), angle: rand(200, 340), gravity: 900 }, onComplete: () => bit.remove() });
  }
  launches++;
  $('count').textContent = launches === 1 ? '1 launch' : `${launches} launches`;
};

// 07 fine dining: lines rise from behind a mask, frame draws in, badge turns
SplitText.create('#luxTitle', { type: 'lines', mask: 'lines', autoSplit: true,
  onSplit: self => gsap.from(self.lines, { yPercent: 110, duration: 1.2, ease: 'power4.out', stagger: .15, scrollTrigger: { trigger: '#lux', start: 'top 55%' } }) });
gsap.timeline({ scrollTrigger: { trigger: '#lux', start: 'top 55%' } })
  .from('.frame .t, .frame .b', { scaleX: 0, duration: 1.4, ease: 'power3.inOut' }, 0)
  .from('.frame .l, .frame .r', { scaleY: 0, duration: 1.4, ease: 'power3.inOut' }, 0)
  .from('#lux .eyebrow', { autoAlpha: 0, y: 10, duration: .8 }, .3)
  .from('.menu li', { autoAlpha: 0, y: 20, duration: .8, stagger: .12, ease: 'power3.out' }, .6)
  .from('.badge', { autoAlpha: 0, scale: .6, rotation: -90, duration: 1, ease: 'power3.out' }, .8);
whenVisible('#lux', [gsap.to('.badge text', { rotation: 360, svgOrigin: '100 100', duration: 18, ease: 'none', repeat: -1, paused: true })]);

// 08 retro desktop: windows pop open, drag, close to the taskbar, reopen
const wins = gsap.utils.toArray('.win');
$('meter').innerHTML = '<i></i>'.repeat(14);
gsap.from(wins, { scale: 0, duration: .3, ease: 'steps(5)', stagger: .3, scrollTrigger: { trigger: '#retro', start: 'top 55%' } });
wins.forEach(w => {
  Draggable.create(w, { trigger: w.querySelector('.bar'), bounds: '#retro' });
  const title = w.querySelector('.bar span').textContent;
  w.querySelector('.x').onclick = () => {
    gsap.to(w, { scale: 0, duration: .25, ease: 'steps(5)', onComplete: () => { w.hidden = true; } });
    const task = document.createElement('button');
    task.textContent = title;
    task.onclick = () => { w.hidden = false; gsap.fromTo(w, { scale: 0 }, { scale: 1, duration: .25, ease: 'steps(5)' }); task.remove(); };
    $('tasks').append(task);
  };
});
$('start').onclick = () => [...$('tasks').children].forEach(t => t.click());
whenVisible('#retro', [gsap.timeline({ repeat: -1, repeatDelay: .5, paused: true })
  .to('#meter i', { opacity: 1, duration: .01, stagger: .15 })
  .set('#meter i', { opacity: 0 }, '+=.6')]);
const clock = () => { $('clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
clock();
setInterval(clock, 15000);

// 09 neon: sun rises with scroll, road rushes past, sign draws then flickers on
const NS = 'http://www.w3.org/2000/svg';
function addLine(group, attrs) {
  const l = document.createElementNS(NS, 'line');
  Object.entries({ ...attrs, 'vector-effect': 'non-scaling-stroke' }).forEach(([k, v]) => l.setAttribute(k, v));
  group.append(l);
  return l;
}
for (let x = -1000; x <= 1400; x += 60) addLine($('gridV'), { x1: 200, y1: 0, x2: x, y2: 100 });
const rungs = [...Array(14)].map(() => addLine($('gridH'), { x1: 0, x2: 400, y1: 0, y2: 0 }));
const road = { phase: 0 };
const drawRoad = () => rungs.forEach((l, i) => { const y = 100 / (i + 2 - road.phase); l.setAttribute('y1', y); l.setAttribute('y2', y); });
drawRoad();
whenVisible('#synth', [gsap.to(road, { phase: 1, duration: .7, ease: 'none', repeat: -1, onUpdate: drawRoad, paused: true })]);
gsap.fromTo('.sun', { yPercent: 45 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#synth', start: 'top bottom', end: 'center center', scrub: true } });
gsap.timeline({ scrollTrigger: { trigger: '#synth', start: 'top 55%' } })
  .fromTo('.sign text', { strokeDasharray: 1200, strokeDashoffset: 1200 }, { strokeDashoffset: 0, duration: 2.4, ease: 'power1.inOut' })
  .to('.sign text', { keyframes: { fillOpacity: [0, .9, .1, 1, .3, 1], easeEach: 'steps(1)' }, duration: .8, ease: 'none' })
  .from('#synth .when', { autoAlpha: 0, y: 12, duration: .6 }, '-=.3');

// 10 shop: filter with Flip, items fly into the bag
const items = gsap.utils.toArray('#grid .item');
document.querySelectorAll('.filters button').forEach(btn => btn.onclick = () => {
  const state = Flip.getState(items);
  items.forEach(it => { it.style.display = btn.dataset.f === 'all' || it.dataset.cat === btn.dataset.f ? '' : 'none'; });
  document.querySelectorAll('.filters button').forEach(b => b.classList.toggle('on', b === btn));
  Flip.from(state, { duration: .6, ease: 'power3.inOut', absolute: true,
    onEnter: els => gsap.fromTo(els, { autoAlpha: 0, scale: .6 }, { autoAlpha: 1, scale: 1, duration: .5 }),
    onLeave: els => gsap.to(els, { autoAlpha: 0, scale: .6, duration: .4 }) });
});
let bag = 0;
document.querySelectorAll('.add').forEach(btn => btn.onclick = () => {
  const a = btn.getBoundingClientRect(), c = $('cart').getBoundingClientRect();
  const dot = document.createElement('i');
  dot.className = 'fly';
  dot.style.background = getComputedStyle(btn.closest('.item')).getPropertyValue('--c');
  document.body.append(dot);
  gsap.set(dot, { x: a.left + a.width / 2, y: a.top + a.height / 2 });
  gsap.to(dot, { x: c.right - 20, duration: .7, ease: 'power1.inOut' });
  gsap.to(dot, { y: c.top + c.height / 2, duration: .7, ease: 'back.in(2.5)', onComplete() {
    dot.remove();
    $('cartN').textContent = ++bag;
    gsap.fromTo('#cart', { scale: 1.25 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.4)' });
  } });
  gsap.fromTo(btn, { rotation: 0 }, { rotation: 180, duration: .4 });
});

// 11 spotlight: follows the pointer, grows on press, wanders when left alone
const torch = $('torch'), art = torch.querySelector('.art');
gsap.set(art, { '--x': torch.offsetWidth / 2 + 'px', '--y': torch.offsetHeight / 2 + 'px', '--r': '120px' });
const aimX = gsap.quickTo(art, '--x', { duration: .45, ease: 'power3' });
const aimY = gsap.quickTo(art, '--y', { duration: .45, ease: 'power3' });
const wander = gsap.to(art, { '--x': () => rand(.15, .85) * torch.offsetWidth + 'px', '--y': () => rand(.2, .8) * torch.offsetHeight + 'px', duration: 1.8, ease: 'sine.inOut', repeat: -1, repeatRefresh: true, paused: true });
let torchOn = false, touched = false;
const idle = gsap.delayedCall(2.5, () => { touched = false; if (torchOn && !calm) wander.invalidate().restart(); }).pause();
const aim = e => {
  const r = torch.getBoundingClientRect();
  touched = true;
  wander.pause();
  idle.restart(true);
  aimX(e.clientX - r.left);
  aimY(e.clientY - r.top);
};
torch.addEventListener('pointermove', aim);
torch.addEventListener('pointerdown', e => { aim(e); gsap.to(art, { '--r': '210px', duration: .4, ease: 'back.out(2)' }); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(t => torch.addEventListener(t, () => gsap.to(art, { '--r': '120px', duration: .5 })));
ScrollTrigger.create({ trigger: torch, start: 'top bottom', end: 'bottom top', onToggle: s => {
  torchOn = s.isActive;
  if (torchOn && !touched && !calm) wander.invalidate().restart();
  else if (!torchOn) wander.pause();
} });

// 12 button feel: magnetic, squishy, ripple (the roll-over one is plain CSS)
document.querySelectorAll('.mag').forEach(btn => {
  const label = btn.querySelector('span'), field = btn.closest('.field');
  const follow = (el, prop) => gsap.quickTo(el, prop, { duration: .4, ease: 'power3' });
  const bx = follow(btn, 'x'), by = follow(btn, 'y'), lx = follow(label, 'x'), ly = follow(label, 'y');
  field.addEventListener('pointermove', e => {
    const r = btn.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    bx(dx * .4); by(dy * .4); lx(dx * .2); ly(dy * .2);
  });
  field.addEventListener('pointerleave', () => { bx(0); by(0); lx(0); ly(0); });
});
document.querySelectorAll('.squish').forEach(btn => {
  btn.addEventListener('pointerdown', () => gsap.to(btn, { scaleX: 1.2, scaleY: .8, duration: .15, ease: 'power2.out' }));
  ['pointerup', 'pointerleave'].forEach(t => btn.addEventListener(t, () => gsap.to(btn, { scaleX: 1, scaleY: 1, duration: .9, ease: 'elastic.out(1.2,.25)' })));
});
document.querySelectorAll('.ripple').forEach(btn => btn.addEventListener('pointerdown', e => {
  const r = btn.getBoundingClientRect(), ink = document.createElement('i');
  ink.className = 'ink';
  btn.prepend(ink);
  gsap.set(ink, { x: e.clientX - r.left, y: e.clientY - r.top });
  gsap.fromTo(ink, { scale: 0, opacity: .8 }, { scale: r.width / 8, opacity: 0, duration: .7, ease: 'power2.out', onComplete: () => ink.remove() });
}));

// 13 3D card: tilts toward the pointer with a moving shine, sways on touch screens
const tcard = $('tcard');
gsap.set(tcard, { transformPerspective: 900 });
const tiltX = gsap.quickTo(tcard, 'rotationX', { duration: .5, ease: 'power3' });
const tiltY = gsap.quickTo(tcard, 'rotationY', { duration: .5, ease: 'power3' });
$('tilt').addEventListener('pointermove', e => {
  const r = tcard.getBoundingClientRect();
  const px = gsap.utils.clamp(0, 1, (e.clientX - r.left) / r.width), py = gsap.utils.clamp(0, 1, (e.clientY - r.top) / r.height);
  tiltY((px - .5) * 30);
  tiltX((.5 - py) * 30);
  tcard.style.setProperty('--gx', px * 100 + '%');
  tcard.style.setProperty('--gy', py * 100 + '%');
});
$('tilt').addEventListener('pointerleave', () => { tiltX(0); tiltY(0); });
gsap.from(tcard, { y: 60, scale: .9, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#tilt', start: 'top 60%' } });
if (matchMedia('(hover: none)').matches) whenVisible('#tilt', [gsap.to(tcard, { rotationY: 14, rotationX: 6, duration: 2.5, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true })]);

// 14 zoom tunnel: the section holds still while scrolling flies you through the rings
const tunnelWords = ['Scroll to dive', 'Deeper', 'Deeper still', 'You made it'];
let tunnelStage = 0;
const tunnel = gsap.timeline({ scrollTrigger: { trigger: '#zoom', pin: true, scrub: .5, end: '+=250%',
  onUpdate: s => {
    const n = Math.min(tunnelWords.length - 1, Math.floor(s.progress * tunnelWords.length));
    if (n === tunnelStage) return;
    tunnelStage = n;
    $('zoomText').textContent = tunnelWords[n];
    gsap.fromTo('#zoomText', { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .4, ease: 'back.out(2)' });
  } } });
gsap.utils.toArray('.tunnel i').forEach((ring, i) =>
  tunnel.fromTo(ring, { scale: .05, rotation: -60 }, { scale: 3.5, rotation: 30, ease: 'power2.in', duration: 1 }, i * .25));

// 15 dashboard: numbers count up, bars grow, line draws, ring fills
const dash = gsap.timeline({ scrollTrigger: { trigger: '#dash', start: 'top 60%' } })
  .from('.tile, .chart', { y: 30, autoAlpha: 0, duration: .6, stagger: .08, ease: 'power3.out' });
document.querySelectorAll('#dash .count').forEach(el => {
  const n = { v: 0 }, suffix = el.dataset.suffix || '';
  dash.to(n, { v: +el.dataset.to, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(n.v) + suffix; } }, .3);
});
const trend = document.querySelector('.line path'), trendLen = trend.getTotalLength(), ringLen = 2 * Math.PI * 40;
dash.from('.barset i', { scaleY: 0, duration: .8, stagger: .06, ease: 'back.out(1.6)' }, .5)
  .fromTo(trend, { strokeDasharray: trendLen, strokeDashoffset: trendLen }, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, .6)
  .fromTo('.ring .fill', { strokeDasharray: ringLen, strokeDashoffset: ringLen }, { strokeDashoffset: ringLen * .25, duration: 1.6, ease: 'power3.out' }, .6);

// end
SplitText.create('#end h2', { type: 'words', mask: 'words', autoSplit: true,
  onSplit: self => gsap.from(self.words, { yPercent: 110, duration: .9, ease: 'power4.out', stagger: .08, scrollTrigger: { trigger: '#end', start: 'top 60%' } }) });

document.fonts.ready.then(() => ScrollTrigger.refresh());
