// Entrance: plays once per browser tab visit. Runs in <head> so a repeat view never flashes it.
(() => {
  const root = document.documentElement;
  let seen = false;
  try {
    seen = sessionStorage.getItem('sm-intro') === '1';
    sessionStorage.setItem('sm-intro', '1');
  } catch { /* storage blocked: the intro just plays again */ }
  // direct links to a section skip it too
  if (seen || location.hash) root.classList.add('no-intro');
  // a tap or key press skips it
  const skip = () => root.classList.add('no-intro');
  addEventListener('pointerdown', skip, { once: true });
  addEventListener('keydown', skip, { once: true });
})();
