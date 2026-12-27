{
const $=i=>document.getElementById(i);
// Views on sheet w11: number, name, note, box in image pixels [x, y, width, height]
const V=[['1','Front elevation','The string closes: 2 + six at 20½ + 24 + 24 + 2 = 175 inches.',[0,50,1110,940]],
['3','Section 2','14-inch base with finger pull, ⅞-inch doors, hinges and shelf pins in position.',[1310,190,450,1540]],
['4','Section 3','Sink, stone top, glass shelves and hidden light strip, all in one cut.',[1740,10,640,1720]],
['5','Backsplash detail','A 2-inch stone recess under the white oak, drawn at 3 inches to the foot.',[985,1290,350,440]]];
const st=$('stage');if(st){const im=st.firstElementChild;let cur=0;
$('tabs').innerHTML=V.map(v=>`<button type="button"><i>${v[0]}</i><b>${v[1]}</b><span>${v[2]}</span></button>`).join('');
const T=[...$('tabs').children];
const go=n=>{cur=n;const[x,y,w,h]=V[n][3],W=st.clientWidth,H=st.clientHeight,k=Math.min(W/w,H/h)*.97;
 im.style.transform=`translate(${W/2-(x+w/2)*k}px,${H/2-(y+h/2)*k}px) scale(${k})`;T.forEach((t,i)=>t.setAttribute('aria-pressed',i===n))};
T.forEach((t,i)=>t.onclick=()=>{im.style.transition='';go(i)});im.style.transition='none';const ro=new ResizeObserver(()=>go(cur));ro.observe(st);}

// Work filter
const all=$('all');if(all){const cards=[...all.children],kinds=['All',...new Set(cards.map(c=>c.dataset.t))];
$('pick').innerHTML=kinds.map((k,i)=>`<button type="button" aria-pressed="${!i}">${k}</button>`).join('');
const B=[...$('pick').children];B.forEach(b=>b.onclick=()=>{B.forEach(x=>x.setAttribute('aria-pressed',x===b));cards.forEach(c=>c.hidden=b.textContent!=='All'&&c.dataset.t!==b.textContent)})}

// Full-screen sheet: click to zoom to actual size around the pointer
const box=$('box');if(box){const pan=$('pan'),big=pan.firstElementChild;
document.querySelectorAll('.sheet').forEach(b=>b.onclick=()=>{pan.className='';big.src=b.dataset.full;big.alt=$('cap').textContent=b.dataset.title;box.showModal()});
$('close').onclick=()=>box.close();
big.onclick=e=>{const r=big.getBoundingClientRect(),s=Math.min(r.width/big.naturalWidth,r.height/big.naturalHeight),px=(e.clientX-r.left-(r.width-big.naturalWidth*s)/2)/s,py=(e.clientY-r.top-(r.height-big.naturalHeight*s)/2)/s;
 if(pan.classList.toggle('big')){const z=big.clientWidth/big.naturalWidth;pan.scrollTo(px*z-pan.clientWidth/2,py*z-pan.clientHeight/2)}};}

// Netlify Forms only receives posts on the real hosts; anywhere else say so instead of pretending.
document.querySelectorAll('form[data-netlify]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const m=f.querySelector('[role=status]');
 if(!/(^|\.)(plinthiastudio\.com|netlify\.app)$/.test(location.hostname)){m.textContent='This is a preview, so nothing was sent.';return}
 m.textContent='Sending…';try{const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(f))});if(!r.ok)throw 0;f.reset();m.textContent='Received. We will reply by email.'}
 catch{m.textContent='That did not go through. Please write to julio@plinthiastudio.com.'}});
}
