// Only the illustrations use these paths. No decorative marks are data targets.
import { clamp } from './motion.js';

const { cos, sin, PI } = Math;

// A folded paper glider. The projected wings trade places as the plane banks.
export function glider(ctx, x, y, angle, bank, size, night, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  const top = night ? '#fdfff8' : '#ffffff';
  const side = night ? '#a5eade' : '#89d5c3';
  const crease = night ? '#429892' : '#208a81';
  function project(u, v, w) {
    return [u - 0.22 * v, v * cos(bank) + w * sin(bank)];
  }
  const nose = project(1.1, 0, 0),
    ridge = project(-0.42, 0, 0),
    belly = project(-0.61, 0, 0.42);
  function triangle(a, b, c, fill) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineTo(...c);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = night ? '#a7fff955' : '#20756c66';
    ctx.lineWidth = 0.046;
    ctx.stroke();
  }
  triangle(nose, project(-0.79, -0.83, 0), ridge, side);
  triangle(nose, ridge, belly, crease);
  triangle(nose, belly, project(-0.54, 0.13, 0), side);
  triangle(nose, project(-0.54, 0.13, 0), project(-0.79, 0.83, 0), top);
  ctx.restore();
}

// Perspective on a still pool. The outer rings spread and lose contrast.
export function pool(ctx, x, y, r, time, dark, opacity = 1) {
  if (opacity <= 0 || r < 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r * 0.132);
  const shadow = ctx.createRadialGradient(0, 0, 0.06, 0, 0, 1.1);
  shadow.addColorStop(0, dark ? '#01151ce6' : '#1479713f');
  shadow.addColorStop(1, dark ? '#01151c00' : '#13938200');
  ctx.globalAlpha = opacity;
  ctx.fillStyle = shadow;
  ctx.fillRect(-1.1, -1.1, 2.2, 2.2);
  ctx.lineWidth = 1 / r;
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.103 + i / 3) % 1;
    const size = 0.26 + t * 1.17;
    ctx.globalAlpha = opacity * sin(t * PI) * 0.85;
    ctx.strokeStyle = dark ? '#8bf6df73' : '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size, 0, -0.05, PI + 0.15);
    ctx.stroke();
    ctx.globalAlpha *= 0.48;
    ctx.strokeStyle = dark ? '#a5ebe858' : '#279a904e';
    ctx.beginPath();
    ctx.arc(0, 0, size + 0.034, -0.4, PI + 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

// Very thin contour lines connect the edges of the illustration. The center
// stays transparent so projected data and clickable markers always read first.
export function wind(ctx, w, h, time, dark, level = 0.68, fade = 0.26) {
  if (!w || !h) return;
  ctx.save();
  const ink = ctx.createLinearGradient(0, 0, w, 0);
  ink.addColorStop(0, dark ? '#76e5dd' : '#45b4a6');
  ink.addColorStop(fade, '#9cdec700');
  ink.addColorStop(1 - fade, '#93d0e600');
  ink.addColorStop(1, dark ? '#9ed9f8' : '#678fc3');
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.9;
  const t = time * 0.225;
  for (let i = 0; i < 12; i++) {
    const f = i / 11,
      b = f - 0.5;
    const left = level + 0.068 * sin(t + 0.66 * f);
    const right = level - 0.21 + 0.095 * cos(t * 0.7 - f);
    ctx.beginPath();
    ctx.moveTo(-4, (left + 0.16 * b) * h);
    ctx.bezierCurveTo(
      w * 0.14,
      (left - 0.08 + 0.13 * cos(t + 3.1 * f)) * h,
      w * 0.29,
      (0.49 - b * 0.36) * h,
      w * 0.53,
      0.54 * h,
    );
    ctx.bezierCurveTo(
      w * 0.71,
      (0.68 - b * 0.14) * h,
      w * 0.83,
      (right + 0.12 * sin(t * 0.57 + 2.8 * f)) * h,
      w + 4,
      (right + 0.21 * b) * h,
    );
    ctx.globalAlpha = (dark ? 0.083 : 0.122) + 0.095 * sin(PI * f) ** 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function wake(ctx, point, progress, radius, color) {
  if (!point || progress <= 0 || progress >= 1) return;
  ctx.save();
  const [x, y] = point;
  for (let i = 0; i < 2; i++) {
    const f = clamp((progress - i * 0.135) / (1 - i * 0.135));
    if (!f) continue;
    const r = (1 - (1 - f) ** 2) * radius;
    ctx.lineWidth = 1.44 - 0.74 * f;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, PI * 2);
    ctx.globalAlpha = sin(PI * Math.pow(f, 0.58)) * (1 - f) * 0.82;
    ctx.strokeStyle = i ? color : '#ffffff';
    ctx.stroke();
  }
  ctx.restore();
}
