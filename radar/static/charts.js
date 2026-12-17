import { icon } from './icons.js';

const lanes = [
  ['news', '动态'],
  ['paper', '论文'],
  ['advisory', '公告'],
];
const calendarDate = (d) => d.slice(5).replace('-', '/');

// Each column is a calendar day. Area follows the smoothed daily counts. Markers
// are spread inside that day's cell for legibility, not to invent a release time.
export function river(o) {
  const dates = o.week.map((d) => d.day);
  const rows = lanes
    .map(([kind, name]) => {
      const cells = dates.map((d) => o.nodes.filter((n) => n.kind === kind && n.day === d));
      const max = Math.max(1, ...cells.map((g) => g.length));
      const amp = (x) =>
        cells.reduce(
          (a, g, i) => a + Math.sqrt(g.length / max) * Math.exp(-(((x - i - 0.5) * 1.86) ** 2)),
          0,
        );
      const xy = Array.from({ length: 141 }, (_, j) => [j * 5, Math.min(14, amp(j / 20) * 11.9 + 1.25)]);
      const edge = (dir) => xy.map(([x, dy]) => x + ',' + (16 + dy * dir).toFixed(1));
      const sum = cells.reduce((n, g) => n + g.length, 0);
      const band = `<svg class="density" viewBox="0 0 700 32" preserveAspectRatio="none" aria-hidden="true">
      <path d="M${edge(-1).join(' L')} L${edge(1).reverse().join(' L')}Z" fill="currentColor" fill-opacity=".11" stroke="currentColor" stroke-opacity=".31" stroke-width=".75"/>
      <path d="M0 16H700" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="2 3"/></svg>`;
      const groups = cells
        .map((group, i) => {
          const label = dates[i] + ' · ' + group.length + ' 条' + name;
          return `<a class="day-cell" href="#feed?kind=${kind}&amp;day=${dates[i]}" title="${label}" aria-label="${label}">
       <svg aria-hidden="true" width="100%" height="32">${group
         .map((node, n) => {
           const id = parseInt(node.id.slice(-4), 16);
           const x = 7 + 86 * ((n + 0.5) / group.length);
           const y = 16 + Math.sin(id * 0.33) * Math.min(10, Math.sqrt(group.length) * 2.1);
           const radius = group.length > 10 ? 2.6 : 3.25;
           return `<circle cx="${x.toFixed(2)}%" cy="${y.toFixed(1)}" r="${radius}" fill="currentColor" opacity="${(0.52 + (id % 37) / 100).toFixed(2)}"/>`;
         })
         .join('')}</svg><span>${group.length} 条</span></a>`;
        })
        .join('');
      return `<div class="lane ${kind}"><a class="lane-name" href="#feed?days=7&amp;kind=${kind}"><i class="dot"></i>${name}<b>${sum}</b></a><div class="lane-band">${band}${groups}</div></div>`;
    })
    .join('');
  return `<section class="flow panel">
    <div class="panel-head"><h2>一周动态</h2><span>近 7 天 · ${o.nodes.length} 条</span><a class="more" href="#feed?days=7">全部内容 ${icon('external', 15)}</a></div>
    ${rows}<div class="axis">${dates.map((d) => `<a href="#daily?day=${d}">${d === o.day ? '今天' : calendarDate(d)}</a>`).join('')}</div>
  </section>`;
}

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
      return `<a href="#papers?day=${day}" title="${label}" aria-label="${label}"><b>${n || ''}</b><svg viewBox="0 0 32 74" aria-hidden="true">${bar(agent, 'agent', 4)}${bar(infra, 'infra', 17)}</svg><span>${i % 2 === 0 || i === 13 ? calendarDate(day) : ''}</span></a>`;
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
