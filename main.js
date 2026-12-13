// Marks JS as available so .reveal content is only hidden when it can be revealed again.
document.documentElement.classList.add('js');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Scroll reveal
const reveals = document.querySelectorAll('.reveal');
if (reducedMotion.matches || !('IntersectionObserver' in window)) {
  reveals.forEach((el) => el.classList.add('in'));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  reveals.forEach((el) => io.observe(el));
}

// Hero: gentle pointer parallax on the logo badge (mouse only, off for reduced motion).
// The transform goes straight onto the wrapper: CSS variables on the parent would restyle every child per move.
const heroVisual = document.getElementById('heroVisual');
const orbTilt = heroVisual && heroVisual.querySelector('.orb-tilt');
if (orbTilt) {
  let frame;
  heroVisual.addEventListener('pointermove', (event) => {
    if (reducedMotion.matches || event.pointerType !== 'mouse') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const r = heroVisual.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - 0.5;
      const y = (event.clientY - r.top) / r.height - 0.5;
      orbTilt.style.transform =
        `translate3d(${x * 14}px, ${y * 9}px, 0) rotateX(${y * -2.2}deg) rotateY(${x * 2.8}deg)`;
    });
  });
  heroVisual.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    orbTilt.style.transform = '';
  });
}

// Automation cards: number each step so they light up one after another
document.querySelectorAll('.pipeflow').forEach((flow) => {
  flow.querySelectorAll('.node').forEach((node, i) => node.style.setProperty('--i', i));
});

// Marquee: duplicate items for a seamless loop; the copy is hidden from screen readers
const marquee = document.getElementById('marquee');
if (marquee) {
  const copy = document.createElement('div');
  copy.className = 'marquee-copy';
  copy.setAttribute('aria-hidden', 'true');
  copy.innerHTML = marquee.innerHTML;
  copy.style.display = 'contents';
  marquee.appendChild(copy);
}

// FAQ: one open at a time, state exposed via aria-expanded.
// The answer grows out of its own card (height + fade) instead of popping in.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function setAnswer(btn, open) {
  const ans = document.getElementById(btn.getAttribute('aria-controls'));
  btn.setAttribute('aria-expanded', String(open));
  if (ans._anim) ans._anim.cancel();
  if (calm() || !ans.animate) { ans.hidden = !open; return; }
  if (open) ans.hidden = false;
  const h = ans.scrollHeight;
  ans.style.overflow = 'hidden';
  const frames = open
    ? [{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }]
    : [{ height: `${h}px`, opacity: 1 }, { height: '0px', opacity: 0 }];
  ans._anim = ans.animate(frames, { duration: open ? 260 : 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  ans._anim.onfinish = () => { ans.style.overflow = ''; if (!open) ans.hidden = true; ans._anim = null; };
}
document.querySelectorAll('.qa button').forEach((btn) => {
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    document.querySelectorAll('.qa button[aria-expanded="true"]').forEach((b) => setAnswer(b, false));
    if (!open) setAnswer(btn, true);
  });
});

// Enquiry dialog — native <dialog> handles focus trapping and Escape
const dialog = document.getElementById('enquiry');
const form = document.getElementById('leadForm');
const statusEl = document.getElementById('dialogStatus');
const serviceInput = form.elements.service;
let lastTrigger = null;

const setStatus = (msg, kind = '') => { statusEl.textContent = msg; statusEl.className = `dialog-status ${kind}`; };

document.querySelectorAll('[data-enquiry]').forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    lastTrigger = trigger;
    serviceInput.value = trigger.dataset.enquiry || '';
    setStatus('');
    dialog.showModal();
    form.elements.name.focus();
  });
});
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); }); // backdrop click
dialog.addEventListener('close', () => { if (lastTrigger) lastTrigger.focus(); });

const LEAD_ENDPOINT = 'https://kcgfunowuvfovknqkmuc.supabase.co/functions/v1/submit-lead';
const fields = () => ({
  name: form.elements.name.value.trim(),
  email: form.elements.email.value.trim(),
  service: serviceInput.value.trim() || 'Automation project',
  // Clipify's form has an optional WhatsApp field; the endpoint only takes details, so fold it in there
  details: [form.elements.details.value.trim(), form.elements.phone?.value.trim() && `WhatsApp: ${form.elements.phone.value.trim()}`]
    .filter(Boolean).join('\n'),
  company: form.elements.company.value.trim(), // honeypot
});

// Our own validation (the form has novalidate): each message says how to fix the field.
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CHECKS = {
  name: (v) => (v ? '' : 'Enter your name so I know who to reply to.'),
  email: (v) => {
    if (!v) return 'Enter your email address, like you@business.com.';
    if (!EMAIL_SHAPE.test(v)) return 'Check your email: it needs an @ and a domain, like you@business.com.';
    return '';
  },
  details: (v) => (v.length >= 5
    ? '' : 'Add a few words about what you need (at least 5 characters).'),
};
let triedSubmit = false;
function checkField(name) {
  const input = form.elements[name];
  const errorEl = document.getElementById(`err-${name}`);
  const message = CHECKS[name](input.value.trim());
  input.setAttribute('aria-invalid', String(Boolean(message)));
  if (errorEl) { errorEl.textContent = message; errorEl.hidden = !message; }
  return !message;
}
Object.keys(CHECKS).forEach((name) => {
  const recheck = () => { if (triedSubmit) checkField(name); };
  form.elements[name].addEventListener('input', recheck);
  form.elements[name].addEventListener('blur', recheck);
});

// Success pulse: the button itself confirms ("Sent ✓" + a ring), then goes back to normal
function pulseSent(btn) {
  const label = btn.dataset.label || btn.textContent;
  btn.dataset.label = label;
  btn.textContent = 'Sent ✓';
  btn.classList.remove('sent'); void btn.offsetWidth; // restart the animation on repeat sends
  btn.classList.add('sent');
  clearTimeout(btn._reset);
  btn._reset = setTimeout(() => { btn.textContent = label; btn.classList.remove('sent'); }, 2500);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  triedSubmit = true;
  const firstBad = Object.keys(CHECKS).filter((name) => !checkField(name))[0];
  if (firstBad) {
    setStatus('');
    form.elements[firstBad].focus();
    return;
  }
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  setStatus('Sending…');
  try {
    const res = await fetch(LEAD_ENDPOINT, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(fields()),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      setStatus("Got it. I'll reply within 24 hours. Thanks!", 'ok');
      pulseSent(btn);
      form.reset();
      triedSubmit = false;
    } else {
      setStatus(data.error || 'That didn’t send. Tap “Email me instead” to send it from your own email.', 'err');
    }
  } catch {
    setStatus('No connection right now. Tap “Email me instead” to send it from your own email.', 'err');
  } finally {
    btn.disabled = false;
  }
});

// "Email me instead": open the visitor's own mail provider, prefilled (plain mailto opens nothing without a mail app)
const chooser = document.getElementById('emailChooser');
const TO = 'dana.automates@gmail.com';
function composeUrls(f) {
  const subject = `Automation enquiry: ${f.service}`;
  const body = `Hi Dana,\n\nName: ${f.name || 'Not provided'}\nProject: ${f.service}\n\n${f.details || 'I would like to discuss a project.'}`;
  const t = encodeURIComponent(TO), s = encodeURIComponent(subject), b = encodeURIComponent(body);
  return {
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${t}&su=${s}&body=${b}`,
    outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${t}&subject=${s}&body=${b}`,
    yahoo: `https://compose.mail.yahoo.com/?to=${t}&subject=${s}&body=${b}`,
    default: `mailto:${TO}?subject=${s}&body=${b}`,
  };
}
document.getElementById('openEmail').addEventListener('click', (event) => {
  chooser.hidden = !chooser.hidden;
  event.currentTarget.setAttribute('aria-expanded', String(!chooser.hidden));
});
chooser.querySelectorAll('[data-provider]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const url = composeUrls(fields())[btn.dataset.provider];
    if (btn.dataset.provider === 'default') window.location.href = url;
    else window.open(url, '_blank', 'noopener');
  });
});
