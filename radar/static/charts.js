import { icon } from './icons.js';

const lanes = [
  ['news', '动态'],
  ['paper', '论文'],
  ['advisory', '公告'],
];
const calendarDate = (d) => d.slice(5).replace('-', '/');

export function paperTrend(o) {
  const dates = Array.from({ length: 14 }, (_, i) =>
    new Date(Date.parse(o.day + 'T12:00Z') - (13 - i) * 86400000).toISOString().slice(0, 10),
  );
  const stats = dates.map(
    (day) => o.paper_week.find((d) => d.day === day) || { day, n: 0, agent: 0, infra: 0 },
  );
  const total = stats.reduce((sum, d) => sum + d.n, 0);
  const height = Math.max(1, ...stats.flatMap((d) => [d.agent, d.infra]));
  const bars = stats
    .map(({ day, agent, infra, n }, i) => {
      const label = `${day} · ${n} 篇论文 | Agent ${agent} · AI Infra ${infra}`;
      const bar = (num, key, x) =>
        `<rect x="${x}" width="11" height="${(num / height) * 72}" y="${74 - (num / height) * 72}" rx="2" class="${key}"/>`;
      const short = i % 2 === 0 || i === 13 ? calendarDate(day) : '';
      return `<a href="#papers?day=${day}" title="${label}"><b>${n || ''}</b><svg viewBox="0 0 32 74" aria-hidden="true">${bar(agent, 'agent', 4)}${bar(infra, 'infra', 17)}</svg><span>${short}</span><i class="for-reader">，${label}</i></a>`;
    })
    .join('');
  const legend = [
    ['agent', 'Agent 安全'],
    ['infra', 'AI Infra 安全'],
  ]
    .map(([k, label]) => {
      const now = stats.slice(-7).reduce((a, d) => a + d[k], 0);
      const delta = now - stats.slice(0, 7).reduce((a, d) => a + d[k], 0);
      return `<a href="#papers?track=${k}&amp;days=7"><i class="dot ${k}"></i>${label}<b>${now}</b><span>${delta > 0 ? '+' : ''}${delta}</span></a>`;
    })
    .join('');
  return `<details class="paper-chart panel" open><summary><b>论文方向走势</b><span>近 14 天 · ${total} 篇</span>${icon('down', 16)}</summary>
  <div class="paper-inside"><div class="paper-bars">${bars}</div>
  <div class="paper-legend"><small>关注方向<strong>7 天</strong><span>较上周</span></small>${legend}</div></div></details>`;
}

export function miniCalendar(when, days, track) {
  const dt = new Date(when + 'T12:00Z');
  const yy = dt.getUTCFullYear(),
    mm = dt.getUTCMonth();
  const count = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(yy, mm, 1)).getUTCDay() + 6) % 7;
  const index = new Map(days.map((a) => [a.day, a.n]));
  const items = Array.from({ length: count }, (_, i) => {
    const current = when.slice(0, 8) + String(i + 1).padStart(2, '0');
    const n = index.get(current) || 0;
    return n || current === when
      ? `<a href="#daily?day=${current}${track ? '&amp;track=' + track : ''}" ${current === when ? 'aria-current="date"' : ''} title="${current} · ${n} 条">${i + 1}</a>`
      : `<span>${i + 1}</span>`;
  });
  return `<div class="calendar"><div class="month">${yy} 年 ${mm + 1} 月</div><div class="date-grid">${Array.from('一二三四五六日', (s) => '<b>' + s + '</b>').join('')}${'<span></span>'.repeat(offset)}${items.join('')}</div></div>`;
}

// A schematic of the three content streams, separate from the quantitative charts.
export function sourcesArt() {
  const routes = lanes
    .flatMap(([k], j) =>
      Array.from({ length: 11 }, (_, i) => {
        const y = 10 + (j * 11 + i) * 5,
          t = (i - 5) * 0.67;
        return `<path class="${k}" d="M5 ${y} C190 ${y + Math.sin(i * 5) * 50} 230 ${86 + t} 412 ${86 + t} H550 C685 ${86 + t} 675 ${26 + j * 61 + t} 842 ${26 + j * 61 + t}"/>`;
      }),
    )
    .join('');
  return `<svg class="source-art" viewBox="0 0 860 182" aria-hidden="true">${routes}<circle cx="485" cy="86" r="34"/><circle cx="485" cy="86" r="42"/></svg>`;
}
// This decorative guilloche varies with the issue date. The quantities are
// printed separately, so its silhouette never implies an hourly distribution.
export function editionArt(when) {
  const phase = Number(when.slice(8)) * 0.17;
  const paths = Array.from({ length: 34 }, (_, i) => {
    const f = i / 33;
    const a = 34 + 17 * Math.sin(phase),
      b = 51 + 16 * Math.cos(phase * 0.6);
    const points = Array.from({ length: 104 }, (_, j) => {
      const t = j / 103;
      const x = 375 * t;
      const y =
        63 +
        ((a * Math.sin(9 * t - 0.6 + f * 2) + b * Math.cos(6 * t + f * 3.1 + phase * 0.2)) * 0.44 +
          Math.cos(f * 4.8 + phase) * 14 +
          Math.cos(13 * t + f * 3.1) * 11) *
          Math.sin(0.08 + 3 * t);
      return (j ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return `<path d="${points}" pathLength="1" stroke="url(#folio-ink)" opacity="${0.46 + 0.25 * Math.sin(i * 0.46)}"/>`;
  }).join('');
  return `<svg class="edition-art" viewBox="0 0 375 126" aria-hidden="true" fill="none" stroke-width=".9" preserveAspectRatio="none">
 <defs><linearGradient id="folio-ink"><stop stop-color="var(--blue)" stop-opacity=".08"/><stop offset=".26" stop-color="var(--blue)"/><stop offset=".66" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--orange)" stop-opacity="0"/></linearGradient></defs>
 ${paths}</svg>`;
}

export function miniBars(days, items) {
  const values = days.map((day) => items.filter((r) => r.day === day.day).length);
  const max = Math.max(1, ...values);
  return `<svg viewBox="0 0 55 22" class="week-strip" role="img" aria-label="最近七天各日收录 ${values.join('、')} 条">
    ${values
      .map((v, j) => {
        const size = v ? 2 + (v / max) * 18 : 1;
        return `<rect x="${j * 8}" y="${21 - size}" width="5" height="${size}" rx="1.4" opacity="${j === 6 ? 1 : v ? 0.5 : 0.25}"/>`;
      })
      .join('')}</svg>`;
}
