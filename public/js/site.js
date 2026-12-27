{
// Close the phone menu after a choice or a tap elsewhere
const menus=document.querySelectorAll('.menu');addEventListener('click',e=>menus.forEach(m=>{if(!m.contains(e.target)||e.target.closest('a'))m.open=false}));

// Netlify Forms only receives posts on the real hosts; anywhere else say so instead of pretending.
document.querySelectorAll('form[data-netlify]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const m=f.querySelector('[role=status]');
 if(!/(^|\.)(plinthiastudio\.com|netlify\.app)$/.test(location.hostname)){m.textContent='This is a preview, so nothing was sent.';return}
 m.textContent='Sending…';try{const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(f))});if(!r.ok)throw 0;f.reset();m.textContent='Received. We will reply by email.'}
 catch{m.textContent='That did not go through. Please write to julio@plinthiastudio.com.'}});
}
