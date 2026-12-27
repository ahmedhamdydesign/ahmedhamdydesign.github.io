// The picture you tap grows into its own page, and shrinks back when you return.
const name=(a,on)=>{const i=a&&a.querySelector('img');if(i)i.style.viewTransitionName=on?'pic':''};
const file=u=>new URL(u,location.href).pathname.replace(/^\/|\.html$/g,'');
addEventListener('click',e=>{const a=e.target.closest('.row>a,.more>a');if(!a)return;document.querySelectorAll('[style*="view-transition-name"]').forEach(i=>i.style.viewTransitionName='');name(a,1);try{sessionStorage.pic=a.id||''}catch{}});
addEventListener('pagereveal',e=>{let id='';try{id=sessionStorage.pic||''}catch{}
  if(!e.viewTransition)return;
  const from=window.navigation&&navigation.activation&&navigation.activation.from&&file(navigation.activation.from.url);
  const f=document.querySelectorAll('.big figure');
  const t=f.length?(id&&document.getElementById(id))||f[0]:from&&[...document.querySelectorAll('.row>a')].find(a=>a.id===id&&file(a.href)===from);
  if(t){name(t,1);e.viewTransition.finished.then(()=>name(t,0))}});
addEventListener('pageswap',e=>{if(!e.viewTransition||document.querySelector('[style*="view-transition-name"]'))return;let id='';try{id=sessionStorage.pic||''}catch{}
  const f=document.querySelectorAll('.big figure');if(f.length)name((id&&document.getElementById(id))||f[0],1)});
addEventListener('pageshow',e=>{if(e.persisted)document.querySelectorAll('[style*="view-transition-name"]').forEach(i=>i.style.viewTransitionName='')});
// Full size view: see the pencil and brush marks. Drag to look around.
let d;
document.addEventListener('click',e=>{const a=e.target.closest('[data-zoom]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||!window.HTMLDialogElement)return;e.preventDefault();
  if(!d){d=document.createElement('dialog');d.innerHTML='<button type="button">Close</button><img alt="">';document.body.append(d);let p=null,m=0;
    d.addEventListener('pointerdown',v=>{m=0;if(v.pointerType==='mouse'){p=[v.clientX,v.clientY,d.scrollLeft,d.scrollTop];d.classList.add('drag')}});
    d.addEventListener('pointermove',v=>{if(!p)return;const x=v.clientX-p[0],y=v.clientY-p[1];m=Math.max(m,Math.abs(x)+Math.abs(y));d.scrollLeft=p[2]-x;d.scrollTop=p[3]-y});
    addEventListener('pointerup',()=>{p=null;d.classList.remove('drag')});d.addEventListener('click',()=>{if(m<6)d.close()});d.addEventListener('close',()=>{document.documentElement.style.overflow=''})}
  const s=a.querySelector('img'),i=d.querySelector('img'),b=s.getBoundingClientRect(),W=+s.getAttribute('width'),w=Math.max(Math.min(W,innerWidth*2.2),innerWidth);
  i.style.setProperty('--w',w+'px');i.width=W;i.height=+s.getAttribute('height');i.src=s.currentSrc||s.src;const big=new Image;big.onload=()=>{i.src=big.src};big.src=a.href;i.alt=s.alt;
  document.documentElement.style.overflow='hidden';d.showModal();const h=w*i.height/i.width;d.scrollLeft=(e.clientX?(e.clientX-b.left)/b.width:.5)*w-innerWidth/2;d.scrollTop=(e.clientY?(e.clientY-b.top)/b.height:.5)*h-innerHeight/2});
