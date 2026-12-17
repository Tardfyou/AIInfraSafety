// The wireframe is a rotating coordinate grid. Only labelled nodes represent topics.
// A topic's radius follows the square root of its distinct article count.
export function orbit(wrap, topics) {
  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tags = [...wrap.querySelectorAll('[data-node]')];
  const pause = wrap.closest('.orbit-panel').querySelector('[data-do="pause"]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches || localStorage.getItem('orbit') === 'paused';
  let visible = false, timer = 0, start = 0, rot = 0, drag = null, pitch = .24, disposed = false;
  let width, height, R, x0, y0, dark, anchors;
  const TAU = Math.PI*2;
  const cos = Math.cos, sin = Math.sin;

  function updateSize(){
    width = wrap.clientWidth;
    height = wrap.clientHeight;
    const scale = Math.min(2,devicePixelRatio || 1);
    canvas.width = width*scale;
    canvas.height = height*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    R = Math.min(width*.295,height*.42);
    x0=width*.50; y0=height*.50;
    const box = canvas.getBoundingClientRect();
    anchors = tags.map((node,i) => {
      const rect=node.getBoundingClientRect();
      return {x:(i<3?rect.right:rect.left)-box.left, y:rect.top+rect.height/2-box.top,
              color:getComputedStyle(node).color, count:topics[i].count};
    });
    draw();
  }

  function point(x,y,z,tilt=pitch) {
    const b = y*cos(tilt)-z*sin(tilt);
    const c = z*cos(tilt)+y*sin(tilt);
    return [x0+R*(x*.97+b*.23),y0+R*(b*.97-x*.23),c];
  }
  function dot([x,y],radius,color,alpha=1){
    ctx.globalAlpha=alpha;
    ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,radius,0,TAU); ctx.fill();
  }
  function line(points,color,alpha,weight=1){
    ctx.strokeStyle=color; ctx.globalAlpha=alpha; ctx.lineWidth=weight; ctx.beginPath();
    points.forEach(([x,y],i)=> i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.stroke();
  }
  function draw(){
    if (!R || !anchors || disposed) return;
    dark = document.documentElement.dataset.theme === 'dark';
    const ink=dark?'#b4bec6':'#71818d';
    const tones=dark?['#ff835d','#38c4b8']:['#fa5a2b','#078f8e'];
    ctx.clearRect(0,0,width,height);
    // Faint celestial plane and calibrated peripheral marks.
    for(let j=0;j<2;j++){
      ctx.beginPath();
      ctx.ellipse(x0,y0,R*(1.37+j*.17),R*(.48+j*.075),-.23,0,TAU);
      ctx.strokeStyle=ink; ctx.globalAlpha=.19; ctx.lineWidth=.7;
      ctx.setLineDash(j?[1,4]:[]); ctx.stroke(); ctx.setLineDash([]);
    }
    for (let i=0;i<120;i++){
      const a=TAU*i/120, k=i%5?1.098:1.13;
      line([[x0+R*cos(a)*1.08,y0+R*sin(a)*1.08],[x0+R*cos(a)*k,y0+R*sin(a)*k]],ink,.38,.7);
    }
    // A lightweight orthographic sphere, including hidden-side points.
    for (let i=1;i<39;i++){
      const lat=Math.PI*(i/39-.5), rr=cos(lat), count=Math.round(82*rr);
      for(let j=0;j<count;j++){
        const lon=rot+TAU*j/count;
        const p=point(rr*cos(lon),sin(lat),rr*sin(lon));
        const front=Math.max(0,p[2]);
        dot(p,.65+front*.32,ink,.17+front*.32);
      }
    }
    const ring = (a,side,r=1)=>{
      const t=side?-.67:.38;
      return point(cos(a)*r,sin(a)*r*sin(t),sin(a)*r*cos(t));
    };
    for(let side=0;side<2;side++){
      const color=tones[side];
      for(const radius of [1.01,1.055,1.14]) {
        line(Array.from({length:121},(_,j)=>ring(j*TAU/120,side,radius)),color,radius===1.055?.63:.24,.75);
      }
      for(let j=0;j<148;j++){
        const a=j/148*TAU+rot*(side?-1:1);
        const p=ring(a,side,1.055+.03*sin(j*19));
        dot(p, j%11?.92:1.9, color, .53+.3*p[2]);
      }
      for(let j=0;j<4;j++){
        const p=ring(j*TAU/4+rot*(side?-1:1)*1.75,side,1.14);
        dot(p,6,color,.10);dot(p,2.15,color,.86);
      }
    }

    const left=[[-.47,-.72],[-.78,.04],[-.42,.67]];
    const right=[[.59,-.6],[.72,-.035],[.51,.72]];
    anchors.forEach(({x,y,color,count},i)=>{
      const side=i<3?-1:1;
      const [dx,dy]=i<3?left[i]:right[i-3];
      const px=x0+R*(dx+.105*sin(rot*2+i));
      const py=y0+R*(dy+.092*cos(rot*2+i));
      const radius=2.35+Math.min(4,Math.sqrt(count)*.64);
      line([[x-side*2,y],[x-side*13,y],[px,py]],color,.52,.85);
      dot([px,py],radius+6,color,.11);
      dot([px,py],radius+2,dark?'#1b2227':'#fff',.9);
      dot([px,py],radius,color,.93);
    });
    ctx.globalAlpha=1;
  }
  function frame(t){
    timer=0;
    if (disposed || !visible || document.hidden || paused || drag!==null) return;
    if(t-start>=48){
      rot+=Math.min(t-start,70)*.000146;
      start=t; draw();
    }
    timer=requestAnimationFrame(frame);
  }
  function refresh(){
    if(!timer && !disposed) timer=requestAnimationFrame(frame);
    pause.classList.toggle('paused',paused);
    pause.setAttribute('aria-label',paused?'播放星图动效':'暂停星图动效');
    pause.title=pause.getAttribute('aria-label');
    draw();
  }
  pause.onclick=()=>{
    paused=!paused;
    localStorage.setItem('orbit',paused?'paused':'play');
    refresh();
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY,rot,pitch];
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    rot=drag[2]+(e.clientX-drag[0])*.013;
    pitch=Math.max(-.8,Math.min(.8,drag[3]-(e.clientY-drag[1])*.01));
    draw();
  };
  canvas.onlostpointercapture=()=>{drag=null;refresh();};
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting; refresh();});
  const ro=new ResizeObserver(updateSize);
  const mo=new MutationObserver(updateSize);
  mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  ro.observe(wrap); io.observe(wrap);
  document.addEventListener('visibilitychange',refresh);
  updateSize(); refresh();
  return () => {disposed=true; cancelAnimationFrame(timer); ro.disconnect(); mo.disconnect();io.disconnect();
    document.removeEventListener('visibilitychange',refresh);};
}
