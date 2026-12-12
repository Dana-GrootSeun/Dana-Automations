// Lettering for the home-page cord (cord-trail.js): rounded lowercase letters and stick men, each one
// continuous line, because a cord can't lift off the page. The cord runs along the baseline and each
// letter rises out of it; where a stroke has to come back, it runs back over its own line, so it still
// looks like one clean stroke with round ends. Units: 1 = the height of a small letter, y points up,
// every shape starts on the baseline at the left. A point listed twice is a sharp corner.
window.cordWords = (() => {
  const TOP = 1.55;   // height of the tall letters (h, l)

  // Points along a circle of radius r around (cx, cy), from angle a0 to a1 (radians), about every 0.1.
  const arc = (cx, cy, r, a0, a1) => {
    const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / 0.1));
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = a0 + ((a1 - a0) * i) / n;
      return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
    });
  };
  const twice = (...pts) => pts.flatMap((p) => [p, p]);   // a turn-back or sharp corner
  const R = 0.5, PI = Math.PI;
  // Up a stem at x from the baseline (with a small rounded foot), to height y and back down.
  const stem = (x, y) => [[x - 0.1, 0], [x - 0.02, 0.04], ...twice([x, y]), [x, 0.15], [x + 0.03, 0.02], [x + 0.12, 0]];
  // A round arch from the stem at x0 over to x0 + 2r, down the right leg to the baseline.
  const arch = (x0, r) => [[x0, 0.3], ...arc(x0 + r, 1 - r, r, PI, 0), [x0 + 2 * r, 0.3], [x0 + 2 * r + 0.03, 0.03], [x0 + 2 * r + 0.13, 0]];

  const LETTERS = {
    // bowl, then the stem on its right side, up to the top and back down
    a: [1.3, [[0, 0], [0.5, 0], ...arc(0.5, R, R, -PI / 2, 1.5 * PI), ...arc(0.5, R, R, -PI / 2, 0), ...twice([1, 1]), [1, 0.15], [1.03, 0.02], [1.3, 0]]],
    // open on the right: round to the bottom end, back, then over the top to the top end and back
    c: [1.2, [[0, 0], [0.5, 0], ...arc(0.5, R, R, -PI / 2, -0.75), ...arc(0.5, R, R, -0.75, -PI / 2).slice(1),
      ...arc(0.5, R, R, -PI / 2, -2 * PI + 0.75).slice(1), ...arc(0.5, R, R, -2 * PI + 0.75, -PI / 2).slice(1), [1.2, 0]]],
    // up the left side to the bar, across, then round over the top and down to an open end
    e: [1.2, [[0, 0], [0.5, 0], ...arc(0.5, R, R, -PI / 2, -PI), ...twice([0, 0.5]), ...twice([1, 0.5]),
      ...arc(0.5, R, R, 0, 1.5 * PI + 0.75), ...arc(0.5, R, R, 1.5 * PI + 0.75, 1.5 * PI).slice(1), [1.2, 0]]],
    h: [1.2, [[0, 0], ...stem(0.12, TOP).slice(0, 4), [0.12, 0.15], ...arch(0.12, 0.4), [1.2, 0]]],
    l: [0.5, [[0, 0], ...stem(0.12, TOP), [0.5, 0]]],
    m: [1.75, [[0, 0], ...stem(0.12, 1).slice(0, 4), [0.12, 0.15], ...arch(0.12, 0.35).slice(0, -2), ...twice([0.82, 0]), ...arch(0.82, 0.35), [1.75, 0]]],
    o: [1.2, [[0, 0], [0.5, 0], ...arc(0.5, R, R, -PI / 2, 1.5 * PI), [1.2, 0]]],
    ' ': [0.6, []],
  };

  // Head, then a waving right arm. Lines are traced twice where needed, so they look single.
  const head = Array.from({ length: 9 }, (_, i) => {
    const t = -Math.PI / 2 + (Math.PI * 2 * (i + 1)) / 9;
    return [0.6 + 0.45 * Math.cos(t), 2.45 + 0.45 * Math.sin(t)];
  });
  // Arms join at the shoulder (below the neck), so the waving hand stays clear of the head.
  const STICKMAN = [1.8, [
    [0, 0], [0, 0], [0.6, 1.1], [0.6, 1.1], [0.6, 1.7], [0.6, 1.7], [0.05, 1.2], [0.05, 1.2], [0.6, 1.7], [0.6, 1.7],
    [0.6, 2], [0.6, 2], ...head, [0.6, 2], [0.6, 2], [0.6, 1.7], [0.6, 1.7], [1.35, 2.35], [1.35, 2.35], [0.6, 1.7], [0.6, 1.7],
    [0.6, 1.1], [0.6, 1.1], [1.2, 0], [1.2, 0], [1.8, 0],
  ]];

  // A circle as points, starting and ending at angle a0 (radians), so a line can run in and back out.
  const ring = (cx, cy, r, a0, n = 10) => Array.from({ length: n + 1 }, (_, i) => {
    const t = a0 + (Math.PI * 2 * i) / n;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  });
  // Hands on hips: each arm is a little triangle from the shoulder out to the elbow and back in to the hip.
  const HIPS = [1.8, [
    [0, 0], ...twice([0.4, 0], [0.9, 1.1], [0.9, 1.9], [0.35, 1.6], [0.88, 1.3], [0.9, 1.9], [0.9, 2.05]),
    ...ring(0.9, 2.45, 0.4, -Math.PI / 2),
    ...twice([0.9, 2.05], [0.9, 1.9], [1.45, 1.6], [0.92, 1.3], [0.9, 1.1], [1.4, 0]), [1.8, 0],
  ]];

  // Detective: leaning forward, peering through a magnifying glass held out in front.
  // The glass is held out at arm's length with a thick handle (the line runs up one side and back down
  // the other), so it reads as a magnifying glass and not as a ball or a second head.
  const DETECTIVE = [2.6, [
    [0, 0], ...twice([0.3, 0], [0.7, 1], [0.95, 1.8], [1.02, 1.98]),
    ...ring(1.15, 2.36, 0.38, -Math.PI * 0.6),
    ...twice([1.02, 1.98], [0.95, 1.8], [1.3, 1.2], [1.65, 1.215], [2.02, 1.725]),
    ...ring(2.15, 2, 0.3, -Math.PI * 0.7, 12),
    ...twice([1.92, 1.795], [1.55, 1.285], [1.3, 1.2], [0.95, 1.8], [0.7, 1], [1.1, 0]), [2.6, 0],
  ]];

  const DOODLES = { stickman: STICKMAN, hips: HIPS, detective: DETECTIVE };

  // A whole word (or a doodle by name) as one list of points, and its width.
  function shape(name) {
    if (DOODLES[name]) return { width: DOODLES[name][0], points: DOODLES[name][1] };
    let x = 0;
    const points = [];
    [...name].forEach((ch) => {
      const [width, pts] = LETTERS[ch] || LETTERS[' '];
      pts.forEach(([u, v]) => points.push([x + u, v]));
      x += width;
    });
    return { width: x, points };
  }

  return { shape, isDoodle: (name) => name in DOODLES };
})();
