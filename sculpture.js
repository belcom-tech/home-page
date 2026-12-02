(() => {
  const canvas = document.querySelector('#art');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ringCount = 152, segments = 32, tau = Math.PI * 2;
  const faces = [];
  const palette = Array.from({length: 64}, (_, i) => {
    const l = i / 63;
    return 'rgb(' + [40 + 196*l, 65 + 177*l, 158 + 97*l].map(Math.round).join(',') + ')';
  });
  const unit = v => v.map(n => n / Math.hypot(...v));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  function center(t) {
    const radius = 1.85 + .7 * Math.cos(3*t);
    return [radius*Math.cos(2*t), radius*Math.sin(2*t), .95*Math.sin(3*t)];
  }
  for (let i=0; i<ringCount; i++) {
    const t=tau*i/ringCount, c=center(t), next=center(t+.001);
    const axis=unit(next.map((v,j)=>v-c[j])), u=unit(cross(axis,[0,0,1])), v=cross(axis,u);
    for (let j=0; j<segments; j++) {
      const s=tau*j/segments;
      const [nx,ny,nz]=u.map((a,k)=>a*Math.cos(s)+v[k]*Math.sin(s));
      faces.push({x:c[0]+nx*.58,y:c[1]+ny*.58,z:c[2]+nz*.58,nx,ny,nz});
    }
  }
  let yaw=.55, tilt=.59, vx=0, vy=0, pointer=null, lastX=0, lastY=0, lastMove=0;
  let frame=0, lastFrame=0, visible=false, introduced=false, dirty=true;
  let width=0,height=0;
  function resize() {
    width=canvas.clientWidth; height=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    dirty=true; schedule();
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    const scale=Math.min(width/6.85,height/6.1);
    const co=Math.cos(yaw), si=Math.sin(yaw), ct=Math.cos(tilt), st=Math.sin(tilt);
    for (const p of faces) {
      const b=p.x*si+p.y*co, n=p.nx*si+p.ny*co;
      p.px=width/2+(p.x*co-p.y*si)*scale;
      p.py=height*.51+(b*ct-p.z*st)*scale;
      p.depth=b*st+p.z*ct;
      p.front=n*st+p.nz*ct;
      const light=.38+.42*p.front-.42*(n*ct-p.nz*st)-.30*(p.nx*co-p.ny*si);
      p.shade=Math.round(63*Math.min(1,Math.max(0,light)));
    }
    faces.sort((a,b)=>a.depth-b.depth);
    const base=Math.max(1,scale*.139);
    for(const p of faces){
      ctx.fillStyle='#192d8d';ctx.fillRect(p.px-base/2,p.py-base/2,base,base);
      if(p.front<0) continue;
      const size=base*(.35+.57*p.shade/63);
      ctx.fillStyle=palette[p.shade];ctx.fillRect(p.px-size/2,p.py-size/2,size,size);
    }
  }
  function schedule() {
    if(visible && !document.hidden && !frame) frame=requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=0;
    const dt=Math.min((now-lastFrame)/1000,.04);lastFrame=now;
    const moving=pointer===null && !reduced.matches && Math.abs(vx)+Math.abs(vy)>.014;
    if(moving) {
      yaw+=vx*dt;tilt=Math.max(-1.35,Math.min(1.35,tilt+vy*dt));
      const drag=Math.exp(-2.4*dt);vx*=drag;vy*=drag;
    }
    if(moving || dirty) draw();
    dirty=false;
    if(moving) schedule();
  }
  canvas.onpointerdown=e=>{
    if(pointer!==null || e.button!==0) return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);
    lastX=e.clientX;lastY=e.clientY;lastMove=e.timeStamp;vx=vy=0;
    canvas.classList.add('dragging');
  };
  canvas.onpointermove=e=>{
    if(pointer!==e.pointerId) return;
    const dx=(e.clientX-lastX)*.012,dy=(e.clientY-lastY)*.008;
    const dt=Math.max(12,e.timeStamp-lastMove)/1000;
    yaw+=dx;tilt=Math.max(-1.35,Math.min(1.35,tilt+dy));
    vx=Math.max(-6,Math.min(6,dx/dt));vy=Math.max(-4,Math.min(4,dy/dt));
    lastX=e.clientX;lastY=e.clientY;lastMove=e.timeStamp;dirty=true;schedule();
  };
  function release(e){
    if(pointer!==e.pointerId) return;
    if(e.type!=='pointerup' || e.timeStamp-lastMove>100 || reduced.matches) vx=vy=0;
    pointer=null;canvas.classList.remove('dragging');schedule();
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
  document.querySelector('#turn').onclick=()=>{
    if(reduced.matches){yaw+=.6;dirty=true;}else{vx=3.4;vy=.45;}
    schedule();
  };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible && !introduced){introduced=true;if(!reduced.matches) vx=1.6;}
    if(visible){dirty=true;schedule();}
    else{cancelAnimationFrame(frame);frame=0;}
  }).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{vx=vy=0;dirty=true;schedule();});
})();
