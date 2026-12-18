
(function(){'use strict';var fr=(document.documentElement.lang||'').indexOf('fr')===0;
var T=fr?{badge:'Client vérifié',load:'Charger plus d’avis',all:'Tous',verified:'Vérifiés',recent:'Plus récents',top:'Meilleures notes',reviews:'avis',promo:'Merci ! Votre code promo -10 % :',pending:'Merci ! Avis reçu, en attente d’approbation. Votre code promo -10 % :'}
:{badge:'Verified Customer',load:'Load More Reviews',all:'All',verified:'Verified',recent:'Most Recent',top:'Top Rated',reviews:'reviews',promo:'Thank you! Your 10% promo code:',pending:'Thank you! Review received, pending approval. Your 10% promo code:'};
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function stars(n){return '★'.repeat(n)+'☆'.repeat(5-n)}
function card(r){var d=new Date(r.date).toLocaleDateString(fr?'fr-CA':'en-CA',{year:'numeric',month:'long',day:'numeric'});
return '<article class="op-rev-card"><p class="op-rev-name">'+esc(r.name)+'</p>'+
'<div class="op-rev-stars" aria-label="'+r.stars+'/5">'+stars(r.stars)+'</div>'+
(r.title?'<div class="op-rev-title">'+esc(r.title)+'</div>':'')+'<p class="op-rev-text">'+esc(r.text)+'</p>'+
'<p class="op-rev-meta">'+esc(r.pack)+' · '+d+'</p>'+
(r.verified?'<span class="op-rev-badge">✓ '+T.badge+'</span>':'')+'</article>'}
var feed=[];try{feed=buildDatabase()}catch(e){}
var mine=[];try{mine=JSON.parse(localStorage.getItem('officialprop-my-reviews')||'[]')}catch(e){}
feed=mine.concat(feed);
// homepage
var home=document.getElementById('op-home-reviews');
if(home){home.innerHTML=feed.slice(0,6).map(card).join('')}
// full page
var grid=document.getElementById('op-reviews-grid');
if(grid){var filter='all',sort='recent',shown=12;
function view(){var v=feed.filter(function(r){return filter==='all'||(filter==='verified'?r.verified:r.stars===+filter)});
if(sort==='top')v=v.slice().sort(function(a,b){return b.stars-a.stars||new Date(b.date)-new Date(a.date)});
grid.innerHTML=v.slice(0,shown).map(card).join('');
var lm=document.getElementById('op-load-more');if(lm)lm.style.display=shown<v.length?'':'none';
var c=document.getElementById('op-reviews-count');if(c)c.textContent=v.length.toLocaleString(fr?'fr-CA':'en-CA')+' '+T.reviews;}
document.querySelectorAll('[data-rev-filter]').forEach(function(b){b.addEventListener('click',function(){filter=b.dataset.revFilter;shown=12;document.querySelectorAll('[data-rev-filter]').forEach(function(x){x.setAttribute('aria-pressed',x===b)});view()})});
var sel=document.getElementById('op-rev-sort');if(sel)sel.addEventListener('change',function(){sort=sel.value;shown=12;view()});
var lm=document.getElementById('op-load-more');if(lm)lm.addEventListener('click',function(){shown+=12;view()});
view();
// form
var form=document.getElementById('op-review-form'),rating=5;
document.querySelectorAll('.op-star-btn').forEach(function(b){b.addEventListener('click',function(){rating=+b.dataset.stars;document.querySelectorAll('.op-star-btn').forEach(function(x){x.classList.toggle('on',+x.dataset.stars<=rating)})})});
if(form)form.addEventListener('submit',function(e){e.preventDefault();
var code=(document.getElementById('rv-code').value||'').trim();
var rev={name:document.getElementById('rv-name').value.trim(),pack:document.getElementById('rv-pack').value,stars:rating,title:document.getElementById('rv-title').value.trim(),text:document.getElementById('rv-text').value.trim(),date:new Date().toISOString(),verified:/^PBS-/i.test(code),code:code};
var promo=generatePromoCode();
try{var arr=JSON.parse(localStorage.getItem('officialprop-my-reviews')||'[]');arr.unshift(rev);localStorage.setItem('officialprop-my-reviews',JSON.stringify(arr))}catch(err){}
if(typeof sendToDiscord==='function')sendToDiscord(rev,promo);
feed.unshift(rev);shown=12;view();
var out=document.getElementById('op-review-result');out.innerHTML='<strong>'+(rev.verified?T.promo:T.pending)+' <span data-allow-copy>'+promo+'</span></strong>';out.style.display='block';
form.reset();});
}
window.__opReviewsFeed=feed;
})();
