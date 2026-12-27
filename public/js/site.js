{
// Close the phone menu after a choice or a tap elsewhere
const menus=document.querySelectorAll('.menu');addEventListener('click',e=>menus.forEach(m=>{if(!m.contains(e.target)||e.target.closest('a'))m.open=false}));

// Netlify Forms only receives posts on the real hosts; anywhere else say so instead of pretending.
// Netlify strips data-netlify from the served page, so match on the hidden form-name field.
document.querySelectorAll('form:has(input[name=form-name])').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const m=f.querySelector('[role=status]');
 if(!/(^|\.)(plinthiastudio\.com|netlify\.app)$/.test(location.hostname)){m.textContent='This is a preview, so nothing was sent.';return}
 m.textContent='Sending…';try{const r=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(f))});if(!r.ok)throw 0;f.reset();m.textContent='Received. We will reply by email.'}
 catch{m.textContent='That did not go through. Please write to julio@plinthiastudio.com.'}});
}
