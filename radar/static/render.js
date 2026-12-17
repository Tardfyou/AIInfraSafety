import {icon} from './icons.js';

export const h = val => String(val ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
export const num = n => Number(n || 0).toLocaleString('zh-CN');
export const tracks = {agent:'Agent 安全',infra:'AI Infra 安全',both:'双方向'};
export const kinds = {news:'动态',paper:'论文',advisory:'公告'};
export const views = {
  home:['grid','安全总览'],hot:['hot','热点追踪'],news:['bolt','实时动态'],papers:['paper','研究论文'],
  advisories:['shield','修复公告'],daily:['daily','安全日报'],saved:['save','我的收藏'],
  hidden:['hide','已隐藏'],sources:['data','信源管理'],feed:['inbox','全部内容'],
};
export const fixedKinds={news:'news',papers:'paper',advisories:'advisory'};
export const title = r => h(r.zh_title || r.title);
export const brief = r => h(r.zh_summary || r.summary);
export const dayText = d => d ? d.slice(5).replace('-', ' / ') : '—';
export const today = () => new Date(Date.now()+28800000).toISOString().slice(0,10);
export function time(ts,withDay=false) {
  if(!ts)return '尚未同步';
  const s=new Date((ts+28800)*1000).toISOString();
  return (withDay || s.slice(0,10)!==today()?s.slice(5,10)+' ':'')+s.slice(11,16);
}
export function prettyDay(d) {
  const dt = new Date(d+'T00:00:00Z');
  return '周'+'日一二三四五六'[dt.getUTCDay()]+'，'+(dt.getUTCMonth()+1)+' 月 '+dt.getUTCDate()+' 日';
}
export function dateText(r,full=false) {
  const prefix = {announcement:'公告',digest:'收录',day:'发布',time:'发布'}[r.precision] || '收录';
  if(full)return r.day + (r.precision==='time'?' '+time(r.published).slice(-5):'')+' '+prefix;
  if(r.precision==='time' && r.day===today()) return '今天 '+time(r.published);
  return (r.day===today()?'今天':r.day.slice(0,4)===today().slice(0,4)?r.day.slice(5):r.day)+' '+prefix;
}
export function link(view,params={}) {
  const q=new URLSearchParams();
  for(const [k,v] of Object.entries(params)) if(v!==''&&v!=null)q.set(k,v);
  return '#'+view+(q.size?'?'+q:'');
}
export function ext(url,text,cls=''){
  if(!/^https?:\/\//.test(url || ''))return '';
  return `<a href="${h(url)}" class="${cls}" target="_blank" rel="noopener noreferrer">${text} ${icon('external',15)}</a>`;
}
export function button(name,what,extra='',cls='plain',label='') {
  return `<button class="${cls}" title="${h(what)}" aria-label="${h(what)}" ${extra}>${icon(name)}${label}</button>`;
}
export const dot = k => `<i class="dot ${k}"></i>`;
export const endMark = () => `<div class="end">已读到这里</div>`;
export function empty(titleText,detail='',reset=true) {
  return `<div class="empty">${icon('inbox',32)}<h3>${h(titleText)}</h3><p>${h(detail)}</p>${reset?'<a class="border-btn" href="#feed">查看全部内容</a>':''}</div>`;
}

export function navigation(view,params,o,status){
  const c=o.counts;
  const navItem=(v,count)=>`<a href="#${v}" ${view===v?'aria-current="page"':''}>${icon(views[v][0],19)}<span>${views[v][1]}</span>${count!==undefined?'<b>'+num(count)+'</b>':''}</a>`;
  const nav=`<div class="navset">${['home','hot','news','papers','advisories','daily'].map(v=>navItem(v)).join('')}</div>
    <div class="navset"><p>关注方向</p>${['agent','infra'].map(k=>`<a class="track-nav" href="#feed?track=${k}" ${view==='feed'&&params.track===k?'aria-current="page"':''}>${dot(k)}<span>${tracks[k]}</span><b>${num(c[k])}</b></a>`).join('')}</div>
    <div class="navset"><p>个人阅读</p>${navItem('saved',c.saved)}${navItem('hidden')}</div>`;
  const scheme=localStorage.getItem('infra-theme') || 'system';
  const bottom=`<div class="navset">${navItem('sources',status.errors || undefined)}<button data-do="rss">${icon('rss',19)}RSS 订阅</button></div>
    <div class="theme-picker" role="group" aria-label="外观">${[['light','sun','浅色'],['system','desktop','跟随系统'],['dark','moon','深色']].map(([mode,symbol,label])=>button(symbol,label,`data-do="theme" data-mode="${mode}" aria-pressed="${scheme===mode}"`)).join('')}</div>`;
  return [nav,bottom];
}

export function heading(view,params,o){
  let caption=views[view][1];
  const c=o.counts;
  const subtitles={
    home:`${prettyDay(o.day)}<i></i>今日 ${num(c.today)} 条<i></i>共收录 ${num(c.total)} 条内容`,
    hot:'近 72 小时，综合来源数、时效和主题相关性排序',
    news:'收录技术动态、研究解读与安全事件，保留原始来源',
    papers:'按原发或 arXiv 公告日期排列，合并同一论文的不同版本',
    advisories:'查看项目维护者发布的安全通告，修复信息以原公告为准',
    daily:'按北京时间归档，原发日期缺失时使用公告或上游日报日期',
    saved:'收藏与笔记保存在本机，可通过搜索快速查找',
    hidden:'已从内容流、检索和日报中移除，随时可以恢复',
    sources:'查看采集状态、最近成功时间和下次检查时间',
    feed:'在两个方向中搜索动态、论文和修复公告',
  };
  if(view==='feed' && params.track)caption=tracks[params.track] || caption;
  if(view==='feed' && params.q)caption='搜索结果';
  const badge=view==='home'?`<div class="direction-switch"><a href="#feed?track=agent">${dot('agent')}Agent 安全</a><a href="#feed?track=infra">${dot('infra')}AI Infra 安全</a></div>`:'';
  return `<div><h1>${caption}</h1><p>${subtitles[view]}</p></div>${badge}`;
}

export function hotList(rows) {
  return `<article class="panel hot-panel"><div class="panel-head"><h2>${icon('hot',21)}热点追踪</h2><span>近 72 小时</span><a class="more" href="#hot">全部 ${icon('next',16)}</a></div>
    <ol>${rows.map((r,i)=>`<li><button class="hot-link" title="${title(r)}" data-open="${r.id}">
      <b class="rank">0${i+1}</b>
      <span class="headline"><strong>${title(r)}</strong><small>${dot(r.track)}${tracks[r.track]}<i></i>${r.publishers>1?num(r.publishers)+' 个来源':h(r.source)}<i></i>${dateText(r)}</small></span>
      ${icon('right',16)}</button></li>`).join('')}</ol>
      ${rows.length?'':empty('近 72 小时暂无热点','有新资料后这里会自动更新。')}</article>`;
}

export function skyTopics(o){
  const groups=[o.topics.filter(t=>t.agent>=t.infra),o.topics.filter(t=>t.agent<t.infra)];
  const used=[...groups[0].slice(0,3),...groups[1].slice(0,3)];
  return [...used,...o.topics.filter(t=>!used.includes(t))].slice(0,6);
}
export function sky(o){
  const points=skyTopics(o);
  const count=k=>o.week.reduce((a,b)=>a+b[k],0);
  return `<article class="panel orbit-panel">
    <div class="panel-head"><h2>${icon('orbit',21)}主题星图</h2><span>近 7 天</span><button class="plain control" data-do="pause" aria-label="暂停星图动效">${icon('pause',15)}${icon('play',15)}</button></div>
    <div id="orbit"><canvas aria-hidden="true"></canvas>
      ${points.map((t,i)=>`<a class="topic-node ${t.agent>=t.infra?'agent':'infra'} node-${i}" data-node="${i}" href="${h(link('feed',{tag:t.label,days:7}))}" title="查看近 7 天的${h(t.label)}内容">${h(t.label)}<b>${t.count}</b></a>`).join('')}
    </div><div class="legend">${['agent','infra'].map(k=>`<a href="#feed?track=${k}&amp;days=7">${dot(k)}${tracks[k]} <strong>${count(k)}</strong></a>`).join('')}</div>
  </article>`;
}

function tagLink(tag,extra={}){
  return `<a class="tag" href="${h(link('feed',{tag,...extra}))}">${h(tag)}</a>`;
}
export function itemRow(r,{rank,hidden=false,compact=false}={}) {
  const name=r.saved_at?'取消收藏':'收藏';
  const type=`<span class="type ${r.kind}">${kinds[r.kind]}</span>`;
  const severity={critical:'严重',high:'高',moderate:'中',medium:'中',low:'低'}[r.severity];
  const secondary=r.reports>1 ? num(r.reports)+' 篇报道 · '+num(r.publishers)+' 个来源':h(r.source);
  const info=brief(r) || h(r.authors) || h(r.original);
  const label=`<a class="track ${r.track}" href="#feed?track=${r.track==='both'?'':r.track}">${dot(r.track)}${tracks[r.track]}</a>`;
  const save=button('save',name,`data-save="${r.id}" aria-pressed="${!!r.saved_at}"`,'plain bookmark');
  return `<article class="item ${r.read_at?'read':''} ${compact?'compact':''}" data-row="${r.id}">
    ${rank?`<b class="rank">${String(rank).padStart(2,'0')}</b>`:''}
    <div class="item-body">
      <div class="meta">${type}${label}<i></i><span class="origin">${secondary}</span><i></i><time title="${dateText(r,true)}">${dateText(r)}</time>${r.zh_title?'<small class="mt">机译</small>':''}</div>
      <h3><button data-open="${r.id}">${title(r)}</button></h3>
      ${info?`<p class="synopsis">${info}</p>`:''}
      <div class="tail">${severity?`<span class="severity ${r.severity}">评级 · ${severity}</span>`:''}
      ${r.tags.slice(0,3).map(t=>tagLink(t)).join('')}${r.note?'<span class="has-note">'+icon('note',14)+' 笔记</span>':''}
      <span class="push"></span>${ext(r.url,'原文','out')}</div>
    </div>
    <div class="row-action">${hidden?button('refresh','恢复',`data-restore="${r.id}"`,'soft-btn','恢复'):save}</div>
    </article>`;
}
export function week(o){
  const max=Math.max(1,...o.week.map(d=>Math.max(d.agent,d.infra)));
  return `<aside class="weekly"><section class="panel">
    <div class="panel-head"><h2>${icon('trend',20)}一周趋势</h2><span>按条数</span></div>
    <div class="bars">${o.week.map(d=>`<a href="#daily?day=${d.day}" title="${d.day} · Agent ${d.agent} 条 / AI Infra ${d.infra} 条">
      <b>${d.total}</b><svg viewBox="0 0 28 96" role="img" aria-label="Agent ${d.agent}，AI Infra ${d.infra}">
      ${['agent','infra'].map((k,i)=>`<rect x="${3+i*12}" y="${96-d[k]*92/max}" width="9" height="${d[k]*92/max}" rx="2.5" class="${k}"/>`).join('')}</svg>
      <span>${d.day.slice(-2)}日</span></a>`).join('')}</div>
    <div class="legend"><span>${dot('agent')}Agent</span><span>${dot('infra')}AI Infra</span></div>
  </section>
  <section class="panel">
    <div class="panel-head"><h2>关注主题</h2><span>近 7 天</span></div>
    <div class="topic-list">${o.topics.slice(0,8).map(t=>`<a href="${h(link('feed',{tag:t.label,days:7}))}"><span>#</span>${h(t.label)}<b>${t.count}</b></a>`).join('')}</div>
  </section>
  <button class="rss-card" data-do="rss">${icon('rss',19)}订阅本地 RSS ${icon('next',16)}</button></aside>`;
}
export function select(name,label,options,params){
  return `<select name="${name}" aria-label="${label}"><option value="">${label}</option>${options.map(([k,v])=>`<option value="${h(k)}" ${String(params[name])===String(k)?'selected':''}>${h(v)}</option>`).join('')}</select>`;
}
export function filters(view,p,o,open){
  const show=!!(p.track||p.kind||p.days||p.source||p.tag||p.sort||p.channel||p.noted);
  const isHome=view==='home';
  return `<div class="filters ${open?'expanded':''}">
    <div class="filter-line">
    ${isHome?'<h2>'+icon('pulse',21)+'最新动态</h2>':''}
    ${!fixedKinds[view]?`<div class="pills" role="group" aria-label="内容类型">
    ${[['','全部'],...Object.entries(kinds)].map(([key,label])=>`<button data-choose="kind" data-value="${key}" aria-pressed="${(p.kind||'')===key}">${label}</button>`).join('')}</div>`:
      `<div class="pills" role="group" aria-label="关注方向">${[['','全部'],['agent','Agent'],['infra','AI Infra']].map(([key,label])=>`<button data-choose="track" data-value="${key}" aria-pressed="${(p.track||'')===key}">${label}</button>`).join('')}</div>`}
    <span class="push"></span><button class="toggle" data-choose="unread" data-value="${p.unread?'':'1'}" aria-pressed="${!!p.unread}">仅未读<span></span></button>
    <button class="plain filter-trigger ${show?'selected':''}" data-do="filter" aria-expanded="${open}" title="更多筛选" aria-label="更多筛选">${icon('filter',17)}<span>筛选</span></button>
    </div>
    <form class="filter-options" ${open?'':'hidden'}>
    ${fixedKinds[view]?'':select('track','全部方向',Object.entries(tracks).slice(0,2),p)}
    ${select('tag','全部主题',o.tags.map(t=>[t.label,t.label]),p)}
    ${view==='hot'?'':select('days','不限时间',[[1,'今天'],[3,'近 3 天'],[7,'近 7 天'],[30,'近 30 天'],[90,'近 90 天']],p)}
    ${select('source','所有来源',o.publishers.map(v=>[v,v]),p)}
    ${!['hot','hidden'].includes(view)?select('sort',view==='saved'?'最近收藏':isHome?'当日混排':'最新发布',view==='saved'?[['new','最新发布']]:isHome?[['new','最新发布'],['seen','最近收录']]:[['seen','最近收录']],p):''}
    ${view==='saved'?select('noted','包含全部',[[1,'仅看有笔记']],p):''}
    <a class="link-btn" href="#${view}">重置</a></form>
    <div class="query-tags">
    ${Object.entries({q:p.q,track:tracks[p.track],tag:p.tag,days:p.days?'近 '+p.days+' 天':'',source:p.source,channel:p.channel,day:p.day}).filter(([,v])=>v).map(([k,v])=>`<button data-choose="${k}" data-value="" class="chip">${h(v)} ${icon('x',14)}</button>`).join('')}
    </div></div>`;
}

export function report(data,p) {
  const options=data.days.slice();
  if(!options.some(x=>x.day===data.day)) options.push({day:data.day,n:data.items.length});
  if(!options.some(x=>x.day===today())) options.push({day:today(),n:0});
  options.sort((a,b)=>b.day.localeCompare(a.day));
  const pos=options.findIndex(x=>x.day===data.day);
  const step=(delta,name,label)=>button(name,label,`data-choose="day" data-value="${options[pos+delta]?.day??''}" ${options[pos+delta]?'':'disabled'}`);
  return `<div class="daily-nav"><div class="date-steps">${step(1,'left','上一期')}
    <select name="day" aria-label="日报日期">${options.map(x=>`<option value="${x.day}" ${x.day===data.day?'selected':''}>${x.day}${x.day===today()?' · 今天':''}</option>`).join('')}</select>
    ${step(-1,'right','下一期')}</div>${select('track','全部方向',Object.entries(tracks).slice(0,2),p)}
    <span class="push"></span><a class="border-btn" aria-label="下载 Markdown 日报" href="/daily/${data.day}.md?track=${h(p.track||'')}" download>${icon('download',16)} <span>下载 Markdown</span></a></div>
    <article class="panel report">
    <div class="report-head"><small>AIINFRA<span>SAFETY</span> &nbsp; / &nbsp; DAILY</small>
    <h2>${prettyDay(data.day)} · ${tracks[p.track]||'安全日报'}</h2>
    <p>${Object.entries(kinds).map(([k,label])=>`<b>${data.counts[k]||0}</b> ${label}`).join('　/　')}</p>
    <div class="tail">${data.topics.map(([k,n])=>tagLink(k,{day:data.day})).join('')}</div></div>
    ${data.items.length?Object.entries(kinds).filter(([k])=>data.counts[k]).map(([k,label])=>`<section class="report-section"><h2>${label} <span>${data.counts[k]}</span></h2>${data.items.filter(r=>r.kind===k).map(r=>itemRow(r,{compact:true})).join('')}</section>`).join(''):empty('这天没有符合条件的记录','可以切换方向或查看上一期日报。',false)}
    </article>`;
}
export function sources(s) {
  const tr=s.translation;
  return `<div class="source-overview panel"><div><small>可用信源</small><b>${s.healthy} / ${s.sources}</b></div><div><small>本轮新增</small><b>${num(s.last_run.added)}</b></div>
    <div><small>上次检查</small><b>${time(s.last_run.finished,true)}</b></div><div><small>本机翻译</small><b>${tr.enabled?(tr.active?'处理中 · ':'已完成 ')+num(tr.count)+' 条':'关闭'}</b></div></div>
    ${s.problem||tr.problem?`<p class="warning">${h(s.problem||tr.problem)}</p>`:''}
    <div class="panel source-table">
      <div class="panel-head"><h2>各信源状态</h2><span>同一条内容可来自多个信源</span></div>
      <div class="table-wrap"><table><thead><tr><th>信源</th><th>同步状态</th><th>已收录</th><th>间隔</th><th>最近成功</th><th>下次检查</th></tr></thead>
      <tbody>${s.channels.map(v=>`<tr><td>${ext(v.url,h(v.name))}</td><td>${v.error?`<span class="warn">待重试 · ${h(v.error)}</span>`:v.success?'<span class="ok">正常</span>':'等待首次同步'}</td>
        <td>${v.count?`<a class="data-link" href="${h(link('feed',{channel:v.id}))}">${v.count} 条</a>`:'0 条'}</td>
        <td>${v.minutes%60? v.minutes+' 分钟':v.minutes/60+' 小时'}</td><td>${time(v.success,true)}</td><td>${v.next_at?time(v.next_at,true):'—'}</td></tr>`).join('')}</tbody></table></div>
    </div>
    <div class="panel info-panel"><h2>收录方式</h2>
      <p>仅保留与智能体或 AI 基础设施有关的安全事件、研究和修复公告。中英文规则可能误判，可在条目详情中隐藏不相关的内容。</p>
      <p>用原文链接、arXiv 编号与公告编号合并重复内容，日期优先采用原文发布时间。日报、趋势按北京时间汇总，同时关联两个方向的条目在总数中只计算一次。</p>
      <p>本地数据库每天保留一份备份。公开信源失败会退避重试，历史内容仍可阅读。信源与同步周期在项目的 sources.toml 里调整，重启服务后生效。</p>
      <p>本站独立实现，设计与部分题录参考 wuyoscar 的 ${ext('https://github.com/wuyoscar/AISafetyHot','AI Safety HOT')}。经本地筛选和分类的上游归档文字按 ${ext('https://creativecommons.org/licenses/by-nc/4.0/','CC BY-NC 4.0')} 使用，原作版权归各自作者与来源所有。</p>
    </div>`;
}
export function drawerHeader(what,id='') {
  return `<div class="drawer-head"><span>${what}</span><span class="push"></span>
    ${id?button('copy','复制本地链接',`data-do="copy-current"`):''}
    ${button('x','关闭','data-do="close"')}</div>`;
}
export function detail(r) {
  const original=r.zh_title?r.title:r.original;
  const save=r.saved_at?'已收藏':'收藏';
  const isStory=a=>a.story && a.story===r.story;
  const grouped=r.related.filter(isStory);
  const related=r.related.filter(a=>!isStory(a));
  const relatedList=(titleText,items)=>items.length?`<section class="rel"><h3>${titleText}</h3>${items.map(a=>`<button data-open="${a.id}"><span>${title(a)}<small>${h(a.source)} · ${a.day}</small></span>${icon('right',16)}</button>`).join('')}</section>`:'';
  return `${drawerHeader(kinds[r.kind]+'详情',r.id)}
  <div class="drawer-body">
    <div class="meta"><span class="track ${r.track}">${dot(r.track)}${tracks[r.track]}</span><i></i>${dateText(r,true)}</div>
    <h2 id="drawer-title">${title(r)}</h2>
    ${original?`<p class="original" lang="en">${h(original)}</p>`:''}
    <div class="byline">${h(r.source)}${r.authors?' · '+h(r.authors):''}</div>
    <div class="tail">${r.tags.map(t=>tagLink(t)).join('')}</div>
    ${brief(r)?`<div class="abstract"><h3>${r.kind==='advisory'?'公告摘要':r.zh_summary?'本机导读':r.kind==='paper'?'研究摘要':'内容摘要'}</h3><p>${brief(r)}</p></div>`:''}
    ${r.zh_title?`<p class="fine">标题${r.zh_summary?'及导读':''}由本机模型翻译整理，关键结论请核对原文。</p>`:''}
    ${r.zh_summary&&r.summary?`<details><summary>查看英文摘要</summary><p lang="en">${h(r.summary)}</p></details>`:''}
    ${r.credit?`<p class="credit">题录或摘要来自 ${ext(r.credit,'AI Safety HOT')} · ${ext('https://creativecommons.org/licenses/by-nc/4.0/','CC BY-NC 4.0')}</p>`:''}
    <div class="item-actions">${ext(r.url,'打开原文','primary')}
      ${button('save',save,`data-save="${r.id}" aria-pressed="${!!r.saved_at}"`,'border-btn bookmark',save)}
      <button class="link-btn" data-read="${r.id}" data-value="${r.read_at?'0':'1'}">${r.read_at?'标为未读':'标为已读'}</button>
      <button class="link-btn" ${r.hidden_at?'data-restore':'data-hide'}="${r.id}">${r.hidden_at?'恢复':'隐藏'}</button>
    </div>
    <form id="notes" data-id="${r.id}"><label for="note">我的笔记</label><textarea id="note" rows="3" maxlength="6000" placeholder="记下思考或后续要读的内容…">${h(r.note)}</textarea>
      <div><small id="note-status">保存在本机 · 记笔记时自动收藏</small><button type="submit" class="border-btn">保存笔记</button></div>
    </form>
    ${relatedList('同一事件的其他报道',grouped)}${relatedList('相关内容',related)}
    <p class="fine">本机首次收录于 ${new Date((r.seen+28800)*1000).toISOString().slice(0,16).replace('T',' ')}（北京时间）</p>
  </div>`;
}
export function subscriptions(p){
  const feed=location.origin+'/feed.xml';
  const links=[['全部内容',''],['Agent 安全','?track=agent'],['AI Infra 安全','?track=infra'],['研究论文','?kind=paper'],['修复公告','?kind=advisory']];
  const keys=['kind','tag','track','q'];
  const q=new URLSearchParams(Object.entries(p).filter(([k,v])=>keys.includes(k) && v));
  if(q.size&&!links.some(([,v])=>v==='?'+q))links.unshift(['当前主题筛选','?'+q]);
  return `${drawerHeader('订阅')}<div class="drawer-body"><h2 id="drawer-title">本机 RSS 订阅</h2><p class="fine">复制链接到能访问本机的 RSS 阅读器。每个订阅最多包含近期 50 条，收藏状态与笔记仅保留在站内。</p>
    ${links.map(([k,v])=>`<div class="feed-url"><strong>${k}</strong><div><a href="${h(feed+v)}" target="_blank" rel="noopener">${h(feed+v)}</a>${button('copy','复制 RSS 地址',`data-copy="${h(feed+v)}"`)}</div></div>`).join('')}
  </div>`;
}
