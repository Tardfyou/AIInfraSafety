// Perspective drawing tools for the custom hardware, agent and book models.
// Coordinates use a right-handed frame, with y vertical. Faces are drawn from
// far to near within each layer; the camera remains above the object.
import { clamp } from './motion.js';

export const tau = 2 * Math.PI;
const { sin, cos, PI } = Math;
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export function studio(ctx, { w, h, yaw, pitch, size = 1, dy = 0, focal = 9 }) {
  const cy = cos(yaw),
    sy = sin(yaw),
    ct = cos(pitch),
    st = sin(pitch);
  const unit = Math.min(w / 4.62, h / 3.94) * size;
  function project([x, y, z]) {
    const f = x * sy + z * cy;
    const d = f * ct + y * st;
    const r = unit / (1 - d / focal);
    return [w * 0.5 + (x * cy - z * sy) * r, h * 0.49 + unit * dy + (f * st - y * ct) * r, d];
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  function path(points, closed) {
    ctx.beginPath();
    for (const [i, p] of points.entries()) {
      const xy = project(p);
      if (i) ctx.lineTo(xy[0], xy[1]);
      else ctx.moveTo(xy[0], xy[1]);
    }
    if (closed) ctx.closePath();
  }
  function fill(points, ink, stroke = null, width = 0.006) {
    path(points, true);
    ctx.fillStyle = ink;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = unit * width;
      ctx.stroke();
    }
  }
  function line(points, ink, width = 0.009, closed = false, dash = []) {
    path(points, closed);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(0.3, unit * width);
    if (dash.length) ctx.setLineDash(dash.map((t) => t * unit));
    ctx.stroke();
    if (dash.length) ctx.setLineDash([]);
  }
  function gradient(from, to, colors) {
    const p = project(from),
      q = project(to);
    const grd = ctx.createLinearGradient(p[0], p[1], q[0], q[1]);
    for (const [i, value] of colors.entries()) {
      if (Array.isArray(value)) grd.addColorStop(value[0], value[1]);
      else grd.addColorStop(i / (colors.length - 1), value);
    }
    return grd;
  }
  function shine(pos, r, tone, strength = 0.42) {
    const [x, y] = project(pos);
    ctx.save();
    const d = unit * r;
    const g = ctx.createRadialGradient(x, y, 0, x, y, d);
    g.addColorStop(0, tone);
    g.addColorStop(0.4, tone + '66');
    g.addColorStop(1, tone + '00');
    ctx.globalAlpha *= strength;
    ctx.fillStyle = g;
    ctx.fillRect(x - d, y - d, 2 * d, 2 * d);
    ctx.restore();
  }
  function ball(pos, r, swatch, stroke = '') {
    const [x, y, z] = project(pos);
    const d = (unit * r) / (1 - z / focal);
    const g = ctx.createRadialGradient(x - d * 0.35, y - d * 0.43, 0, x, y, d * 1.1);
    for (const [i, v] of swatch.entries()) g.addColorStop(i / (swatch.length - 1), v);
    ctx.beginPath();
    ctx.arc(x, y, d, 0, tau);
    ctx.fillStyle = g;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = unit * 0.004;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function softShadow(pos, a, b, tone, strength) {
    const [x, y] = project(pos);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(a * unit, b * unit);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, tone);
    g.addColorStop(0.55, tone + '9a');
    g.addColorStop(1, tone + '00');
    ctx.globalAlpha *= strength;
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function rect(x, y, z, rx, rz, fillet = 0) {
    const rad = clamp(fillet, 0, Math.min(rx, rz));
    if (rad === 0)
      return [
        [x + rx, y, z + rz],
        [x - rx, y, z + rz],
        [x - rx, y, z - rz],
        [x + rx, y, z - rz],
      ];
    const verts = [];
    for (let corner = 0; corner < 4; corner++) {
      const x0 = x + (corner === 0 || corner === 3 ? 1 : -1) * (rx - rad);
      const z0 = z + (corner < 2 ? 1 : -1) * (rz - rad);
      for (let n = 0; n <= 7; n++) {
        const a = ((corner + n / 7) * PI) / 2;
        verts.push([x0 + rad * cos(a), y, z0 + rad * sin(a)]);
      }
    }
    return verts;
  }
  const ring = (x, y, z, r) =>
    range(80, (i) => [x + r * cos((tau * i) / 80), y, z + r * sin((tau * i) / 80)]);
  function plate(x, y, z, rx, rz, depth, rad, style) {
    const { top, edge, side, stroke, base, bevel = 0.012 } = style;
    const roof = rect(x, y, z, rx, rz, rad);
    const foot = roof.map(([u, v, w]) => [u, v - depth, w]);
    const max = Math.hypot(rx, rz);
    const face = gradient([x - max * cy, y, z + max * sy], [x + max * cy, y, z - max * sy], side);
    // Cut the silhouette at the extreme projected corners. Drawing it as one
    // piece avoids seams at adjacent translucent facets.
    const abscissas = roof.map((p) => project(p)[0]);
    const a = abscissas.indexOf(Math.min(...abscissas));
    const b = abscissas.indexOf(Math.max(...abscissas));
    const indices = [];
    for (let n = b; n !== a; n = (n + 1) % roof.length) indices.push(n);
    indices.push(a);
    const bottom = indices.map((i) => foot[i]);
    fill([...indices.map((i) => roof[i]), ...bottom.slice().reverse()], face);
    if (base) line(bottom, base, 0.011);
    fill(roof, gradient([x - rx, y, z - rz], [x + rx, y, z + rz], top), stroke, 0.007);
    if (edge) {
      line(
        indices.map((i) => roof[i]),
        edge,
        bevel,
      );
      line(rect(x, y, z, rx - 0.023, rz - 0.023, Math.max(0, rad - 0.013)), edge, 0.0045, true);
    }
    return roof;
  }
  const metal = {
    top: ['#769098', '#395363', '#20394b', '#39475e', '#648992'],
    side: ['#10232e', '#354458', '#192331', [0.516, '#506879'], [0.55, '#243b4b'], '#112632', '#405865'],
    stroke: '#aefff972',
    base: '#050e21a1',
    edge: '#c8eeff87',
  };
  const bronze = {
    top: ['#fdf3ce', '#f59651', '#f89e6d', '#fcdeb2'],
    side: ['#9d5028', '#f5883c', '#b45118', '#feab58', '#b84f2a'],
    edge: '#ffedc7',
    bevel: 0.008,
  };
  return {
    ctx,
    project,
    fill,
    line,
    gradient,
    shine,
    ball,
    softShadow,
    rect,
    ring,
    plate,
    metal,
    bronze,
    unit,
  };
}
