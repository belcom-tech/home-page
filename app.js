const canvas=document.querySelector('#art'),ctx=canvas.getContext('2d');
let angle=.55;
function render(){
 const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
 canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);
 const points=[],tau=2*Math.PI;
 function center(t){const r=1.85+.7*Math.cos(3*t);return [r*Math.cos(2*t),r*Math.sin(2*t),.95*Math.sin(3*t)]}
 function unit(v){return v.map(n=>n/Math.hypot(...v))}
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 const scale=Math.min(w/6.75,h/5.9);
 for(let i=0;i<248;i++){
  const t=tau*i/248,c=center(t),next=center(t+.001),axis=unit(next.map((v,j)=>v-c[j])),u=unit(cross(axis,[0,0,1])),v=cross(axis,u);
  for(let j=0;j<48;j++){const s=j*tau/48,n=u.map((a,k)=>a*Math.cos(s)+v[k]*Math.sin(s)),p=c.map((a,k)=>a+n[k]*.58);
   function rotate([x,y,z]){const a=x*Math.cos(angle)-y*Math.sin(angle),b=x*Math.sin(angle)+y*Math.cos(angle);return [a,b*.83-z*.56,b*.56+z*.83]}
   const [x,y,z]=rotate(p),normal=rotate(n),light=Math.max(0,Math.min(1,.32+normal[2]*.45-normal[1]*.46-normal[0]*.34));
   points.push([x,y,z,light,normal[2]]);
  }
 }
 points.sort((a,b)=>a[2]-b[2]);
 for(const [x,y,z,l,n] of points){const px=w/2+x*scale,py=h*.51+y*scale;
 ctx.fillStyle='#142a94';ctx.beginPath();ctx.arc(px,py,scale*.055,0,tau);ctx.fill();
 if(n>-.12){ctx.fillStyle='rgb('+Math.round(103+148*l)+','+Math.round(136+116*l)+',255)';const side=scale*(.018+.059*l);ctx.fillRect(px-side/2,py-side/2,side,side)}}
}
new ResizeObserver(render).observe(canvas);
document.querySelector('#turn').onclick=()=>{angle+=.52;render()};
const dialog=document.querySelector('dialog'),kind=document.querySelector('#kind'),statusText=document.querySelector('#status');
document.querySelectorAll('.brief,[data-kind]').forEach(button=>button.onclick=()=>{if(button.dataset.kind)kind.value=button.dataset.kind;statusText.textContent='';dialog.showModal()});
document.querySelector('.close').onclick=()=>dialog.close();
const form = document.querySelector('#form');
const goal = document.querySelector('#goal');

function briefText() {
  goal.value = goal.value.trim();
  if (!goal.reportValidity()) return '';
  return 'Здравствуйте, Belcom Tech!\n\nПродукт: ' + kind.value + '\n\nЗадача: ' + goal.value;
}
form.onsubmit = event => {
  goal.value = goal.value.trim();
  if (!form.reportValidity()) { event.preventDefault(); return; }
  if (location.protocol === 'file:') {
    event.preventDefault();
    statusText.textContent = 'Для отправки откройте размещённую в интернете версию сайта. Здесь можно скачать бриф.';
    return;
  }
};
document.querySelector('#download').onclick = () => {
  const body = briefText();
  if (!body) return;
  const url = URL.createObjectURL(new Blob([body], {type: 'text/plain;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Belcom-Tech-brief.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
