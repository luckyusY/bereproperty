// A firework show on a canvas. Every spark's place is worked out from the time alone, so a slow phone draws fewer pictures but the show looks the same.
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const PALETTES = [['#ffd27a', '#fff3cf'], ['#ff8a66', '#ffd27a'], ['#7fe0d4', '#fff3cf'], ['#ff9fb0', '#ffe3ab'], ['#a9c8ff', '#fff']];
const LIFE = 2.3, CLIMB = 0.95;
const pick = list => list[Math.floor(Math.random() * list.length)];

// Where the sparks of a burst fly to. 1 is the edge of the burst.
const ball = (count = 74) => Array.from({ length: count }, (_, index) => { const depth = 1 - 2 * (index + 0.5) / count, radius = Math.sqrt(1 - depth * depth); return [Math.cos(index * GOLDEN) * radius, Math.sin(index * GOLDEN) * radius]; });
const ring = (count = 40) => Array.from({ length: count }, (_, index) => [Math.cos(index / count * Math.PI * 2), Math.sin(index / count * Math.PI * 2)]);
const star = () => Array.from({ length: 60 }, (_, index) => { const turn = index / 60 * 10, corner = Math.floor(turn), share = turn - corner; const at = step => { const angle = (step * 36 - 90) * Math.PI / 180, radius = step % 2 ? 0.42 : 1; return [Math.cos(angle) * radius, Math.sin(angle) * radius]; }; const [ax, ay] = at(corner), [bx, by] = at(corner + 1); return [ax + (bx - ax) * share, ay + (by - ay) * share]; });
const willow = () => ball(52).map(([x, y]) => [x, y * 0.8 - 0.25]);

// Turns any drawing into a burst: the sparks fly to where the drawing has ink. Used for "2027" and for the house of the logo.
function ink(width, height, draw, step) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), pen = canvas.getContext('2d', { willReadFrequently: true });
  draw(pen);
  const { data } = pen.getImageData(0, 0, width, height), points = [];
  for (let y = step / 2; y < height; y += step) for (let x = step / 2; x < width; x += step) if (data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 120) points.push([(x - width / 2) / (width / 2), (y - height / 2) / (width / 2)]);
  return points;
}
export const words = text => ink(240, 90, pen => { pen.font = '800 88px Manrope, sans-serif'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(text, 120, 48, 236); }, 5.4);
export const drawing = (path, size = 100) => ink(120, 120, pen => { pen.scale(120 / size, 120 / size); pen.fill(new Path2D(path), 'evenodd'); }, 6.4);

// area: [left, right, top, bottom], where bursts may open, as shares of the canvas. ground: where rockets start.
// plan: bursts at fixed moments, [seconds, x, y, size, shape]. pace: seconds between bursts after that. seconds: when the show ends; empty means it goes on.
export function startShow(canvas, { area = [0.08, 0.92, 0.12, 0.45], ground = 1, size = 0.24, pace = 1.1, plan = [], seconds = 0, onEnd } = {}) {
  const pen = canvas.getContext('2d');
  const kinds = [ball, ball, ball, ring, star, willow];
  let frame = 0, start = 0, paused = 0, next = plan.length ? Infinity : 0.2, side = Math.random() < 0.5, live = [], width = 0, height = 0, ended = false;
  const waiting = [...plan];
  const fit = () => { const sharp = Math.min(devicePixelRatio || 1, 1.75); width = canvas.clientWidth; height = canvas.clientHeight; canvas.width = Math.round(width * sharp); canvas.height = Math.round(height * sharp); pen.setTransform(sharp, 0, 0, sharp, 0, 0); };
  const watch = new ResizeObserver(fit);
  watch.observe(canvas); fit();

  const send = (at, x, y, scale, shape) => {
    const own = Array.isArray(shape), kind = own ? null : shape || pick(kinds), colours = pick(PALETTES);
    live.push({ at, x, y, radius: scale * (own ? 1.35 : 1) * Math.min(width, height * 1.6), points: own ? shape : kind(), colours, soft: kind === willow, own, lean: (Math.random() - 0.5) * 0.08, seed: Math.random() * 9 });
  };
  const line = (x1, y1, x2, y2) => { pen.beginPath(); pen.moveTo(x1, y1); pen.lineTo(x2, y2); pen.stroke(); };

  function draw(now) {
    frame = requestAnimationFrame(draw);
    start ||= now;
    const time = (now - start) / 1000;
    while (waiting.length && time >= waiting[0][0]) { const [at, x, y, scale, shape] = waiting.shift(); send(at, x, y, scale, shape); if (!waiting.length) next = time + pace * 1.6; }
    if (time > next && !(seconds && time > seconds - CLIMB - LIFE)) {
      // Left, then right, so two bursts seldom open on top of each other.
      side = !side;
      const [left, right, top, bottom] = area, half = (right - left) / 2;
      send(time, left + (side ? half : 0) + Math.random() * half, top + Math.random() * (bottom - top), size * (0.75 + Math.random() * 0.5));
      next = time + pace * (0.7 + Math.random() * 0.7);
    }
    pen.clearRect(0, 0, width, height);
    pen.lineCap = 'round';
    pen.globalCompositeOperation = 'lighter';
    live = live.filter(shot => time - shot.at < CLIMB + LIFE);
    for (const shot of live) {
      const age = time - shot.at, x = shot.x * width, y = shot.y * height;
      if (age < CLIMB) {
        const place = share => { const eased = 1 - (1 - share) ** 2.2; return [x + shot.lean * width * (1 - eased), ground * height + (y - ground * height) * eased]; };
        const share = age / CLIMB, [headX, headY] = place(share), [tailX, tailY] = place(Math.max(0, share - 0.13));
        const trail = pen.createLinearGradient(tailX, tailY, headX, headY);
        trail.addColorStop(0, '#ffd27a00'); trail.addColorStop(1, '#ffe9bd');
        pen.strokeStyle = trail; pen.globalAlpha = 1 - share ** 6 * 0.8; pen.lineWidth = 2.4; line(tailX, tailY, headX, headY);
        continue;
      }
      const t = age - CLIMB, fade = Math.max(0, 1 - t / LIFE), reach = moment => shot.radius * (1 - Math.exp(-moment * (shot.own ? 3.4 : 2.9)));
      const drop = moment => (shot.soft ? 0.2 : shot.own ? 0.035 : 0.09) * shot.radius * moment * moment * 1.6;
      if (t < 0.2) { const glow = pen.createRadialGradient(x, y, 0, x, y, shot.radius * 0.55); glow.addColorStop(0, shot.colours[1]); glow.addColorStop(1, `${shot.colours[0].slice(0, 7)}00`); pen.globalAlpha = 0.34 * (1 - t / 0.2); pen.fillStyle = glow; pen.beginPath(); pen.arc(x, y, shot.radius * 0.55, 0, 7); pen.fill(); }
      const before = Math.max(0, t - (shot.soft ? 0.24 : shot.own ? 0.05 : 0.1)), far = reach(t), near = reach(before), low = drop(t), high = drop(before);
      shot.points.forEach(([dx, dy], index) => {
        // The last second twinkles, as real sparks do.
        const flicker = fade < 0.45 ? 0.45 + 0.55 * Math.sin(t * 24 + index * 1.7 + shot.seed) : 1;
        const strength = Math.min(1, fade * 1.7) * Math.max(0, flicker);
        if (strength < 0.03) return;
        const fromX = x + dx * near, fromY = y + dy * near + high, toX = x + dx * far, toY = y + dy * far + low;
        pen.strokeStyle = shot.colours[index % 3 ? 0 : 1];
        pen.globalAlpha = strength * 0.24; pen.lineWidth = 6; line(fromX, fromY, toX, toY);
        pen.globalAlpha = strength; pen.lineWidth = 1.9; line(fromX, fromY, toX, toY);
      });
    }
    pen.globalAlpha = 1;
    if (seconds && time > seconds && !live.length && !ended) { ended = true; stop(); onEnd?.(); }
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; watch.disconnect(); document.removeEventListener('visibilitychange', rest); pen.clearRect(0, 0, width, height); }
  // Nothing is drawn while the page is hidden, and the show goes on from the same moment afterwards.
  function rest() { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; paused = performance.now(); } else if (!frame && !ended) { if (start && paused) start += performance.now() - paused; paused = 0; frame = requestAnimationFrame(draw); } }
  document.addEventListener('visibilitychange', rest);
  if (!document.hidden) frame = requestAnimationFrame(draw);
  return stop;
}
