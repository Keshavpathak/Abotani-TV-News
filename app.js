const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
let prefs=Object.assign({lang:'en',theme:'dark',notify:true,city:'Itanagar',cats:[],onboarded:false},store.get('atv_prefs',{}));
let posts=[],slideIdx=0,slideTimer=null,currentPost=null,fontSize=19,topId=null;
const CITIES={Itanagar:[27.10,93.62],Guwahati:[26.14,91.74],Shillong:[25.58,91.89],Kohima:[25.67,94.11],Imphal:[24.82,93.95],Aizawl:[23.73,92.72],Agartala:[23.83,91.28],Gangtok:[27.33,88.61],Patna:[25.59,85.14],Delhi:[28.61,77.21]};
const NAV=[['home','⌂ Home'],['live','((•)) Live TV'],['top','🔥 Top Stories'],['arunachal','⛰ Arunachal'],['northeast','🧭 Northeast'],['india','🇮🇳 India'],['world','🌐 World'],['politics','🏛 Politics'],['business','📊 Business'],['sports','🏆 Sports'],['entertainment','🎬 Entertainment'],['technology','💻 Technology']];
const CATMAP={arunachal:18,northeast:58,india:13,sports:97,technology:10552,entertainment:73,business:10530,world:14};
const SEARCHMAP={politics:'politics government election',top:''};
const PILLS=[['all','▦ All News'],['arunachal','⛰ Arunachal'],['northeast','🧭 Northeast'],['india','🇮🇳 India'],['world','🌐 World'],['politics','🏛 Politics'],['business','📊 Business'],['sports','🏆 Sports'],['entertainment','🎬 Entertainment'],['technology','💻 Tech']];
const base=()=>prefs.lang==='hi'?'https://hindi.abotanitv.in':'https://abotanitv.in';
const esc=s=>{const d=document.createElement('div');d.innerHTML=s||'';return d.textContent};
const ago=d=>{const m=(Date.now()-new Date(d))/6e4;if(m<60)return Math.max(1,Math.round(m))+' minutes ago';if(m<1440)return Math.round(m/60)+' hours ago';return Math.round(m/1440)+' days ago'};
const imgOf=p=>p._embedded?.['wp:featuredmedia']?.[0]?.source_url||'assets/mountain.jpg';
const catOf=p=>p._embedded?.['wp:term']?.[0]?.[0]?.name||'News';
function toast(m){const t=$('#toast');t.textContent=m;t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),2600)}
async function api(path){const r=await fetch(base()+'/wp-json/wp/v2/'+path);if(!r.ok)throw new Error(r.status);return r.json()}
async function fetchPosts(key='all',n=20){
  if(key==='all'||key==='top'||key==='home')return api(`posts?_embed=1&per_page=${n}&categories=18,58,13`);
  if(CATMAP[key]&&prefs.lang==='en')return api(`posts?_embed=1&per_page=${n}&categories=${CATMAP[key]}`);
  const q=SEARCHMAP[key]||key;return api(`posts?_embed=1&per_page=${n}&search=${encodeURIComponent(q)}`);
}
/* ---------- onboarding ---------- */
const OB=[
 {t:'Welcome to Abotani TV',s:'Voice of the Northeast — Arunachal, Northeast aur India ki taaza khabrein, Live TV aur videos, sab ek premium Windows app me.',logo:1},
 {t:'What you will get',s:'Har din ground reports, breaking updates aur khaas shows.',rows:[['📰 Latest News','Arunachal se Delhi tak, har badi khabar sabse pehle'],['📺 Live TV & Videos','Ground reports aur special shows app ke andar'],['🔔 Breaking Alerts','Badi khabar par turant notification'],['⬇ Offline Reading','Saved khabrein bina internet padho']]},
 {t:'Choose your interests',s:'Apni pasand chunein — Home aapke hisaab se sajega.',chips:['Arunachal','Northeast','India','Politics','Business','Sports','Entertainment','Technology','Culture']},
 {t:'Choose language / Bhasha chunein',s:'English ya Hindi — kabhi bhi Settings se badal sakte hain.',chips:['English','Hindi']},
 {t:'Breaking news alerts',s:'Badi khabar aate hi Windows notification milega. Band bhi kar sakte hain.',chips:['Notifications ON','Notifications OFF']},
 {t:'Your city',s:'Weather aur local updates ke liye apna sheher chunein.',city:1}];
let obStep=0;
function renderOB(){
 const o=OB[obStep];let h='';
 if(o.logo)h+=`<img class="logo" src="assets/logo.png">`;
 h+=`<h2>${o.t}</h2><p class="sub">${o.s}</p>`;
 if(o.rows)h+='<div class="ob-list">'+o.rows.map(r=>`<div class="ob-row"><div><b>${r[0]}</b><br><span>${r[1]}</span></div></div>`).join('')+'</div>';
 if(o.chips)h+='<div class="ob-grid">'+o.chips.map(c=>`<button class="ob-chip ${obSelected(c)?'on':''}" data-chip="${c}">${c}</button>`).join('')+'</div>';
 if(o.city)h+=`<div style="max-width:420px;margin:auto"><select id="obCity">${Object.keys(CITIES).map(c=>`<option ${c===prefs.city?'selected':''}>${c}</option>`).join('')}</select></div>`;
 $('#obBody').innerHTML=h;
 $('#obDots').innerHTML=OB.map((_,i)=>`<i class="${i===obStep?'on':''}"></i>`).join('');
 $('#obBack').style.visibility=obStep?'visible':'hidden';
 $('#obNext').textContent=obStep===OB.length-1?'Get Started →':'Next';
 $$('#obBody [data-chip]').forEach(b=>b.onclick=()=>{pickChip(b.dataset.chip);renderOB()});
 const cs=$('#obCity');if(cs)cs.onchange=()=>prefs.city=cs.value;
}
function obSelected(c){
 if(obStep===2)return prefs.cats.includes(c);
 if(obStep===3)return (c==='Hindi')===(prefs.lang==='hi');
 if(obStep===4)return (c.includes('ON'))===prefs.notify;
 return false}
function pickChip(c){
 if(obStep===2){prefs.cats=prefs.cats.includes(c)?prefs.cats.filter(x=>x!==c):[...prefs.cats,c]}
 if(obStep===3)prefs.lang=c==='Hindi'?'hi':'en';
 if(obStep===4)prefs.notify=c.includes('ON');
}
function finishOB(){prefs.onboarded=true;store.set('atv_prefs',prefs);$('#onboard').classList.add('hidden');startApp()}
$('#obNext').onclick=()=>obStep<OB.length-1?(obStep++,renderOB()):finishOB();
$('#obBack').onclick=()=>{if(obStep)obStep--;renderOB()};
$('#obSkip').onclick=finishOB;
/* ---------- shell ---------- */
function buildNav(){
 $('#sideNav').innerHTML=NAV.map(n=>`<button data-nav="${n[0]}">${n[1]}${n[0]==='live'?'<span class="live-badge">LIVE</span>':''}</button>`).join('');
 $('#pills').innerHTML=PILLS.map(p=>`<button data-pill="${p[0]}">${p[1]}</button>`).join('');
 $$('[data-nav]').forEach(b=>b.onclick=()=>go(b.dataset.nav));
 $$('[data-pill]').forEach(b=>b.onclick=()=>go(b.dataset.pill));
}
function markNav(key){$$('#sideNav button').forEach(b=>b.classList.toggle('on',b.dataset.nav===key));$$('#pills button').forEach(b=>b.classList.toggle('on',b.dataset.pill===key))}
async function go(key){
 markNav(key);clearInterval(slideTimer);
 if(key==='live')return liveView();
 if(key==='saved')return listView('Saved Stories',store.get('atv_saved',[]),'Koi saved khabar nahi hai. Article me 🔖 dabakar save karein.');
 if(key==='downloads')return listView('Downloads — Offline',store.get('atv_saved',[]),'Download ki hui khabrein yahan bina internet padh sakte hain.');
 if(key==='history')return listView('Reading History',store.get('atv_history',[]),'Abhi tak kuch nahi padha.');
 if(key==='settings')return settingsView();
 $('#view').innerHTML='<div class="loading">Loading news…</div>';
 try{posts=await fetchPosts(key==='home'?'all':key,20);store.set('atv_cache',posts.map(slim))}catch(e){posts=store.get('atv_cache',[]);if(!posts.length&&DEMO){try{posts=await (await fetch('assets/sample-posts.json')).json()}catch{}}if(posts.length){}else{$('#view').innerHTML='<div class="empty"><h2>News load nahi hui</h2><p>Internet check karke dobara try karein.</p><br><button class="btn red" onclick="go(\''+key+'\')">Retry</button></div>';return}}
 if(!posts.length){$('#view').innerHTML='<div class="empty"><h2>Is section me abhi khabar nahi</h2></div>';return}
 $('#tickText').textContent=posts.slice(0,8).map(p=>esc(p.title.rendered)).join('   •   ');if(key==='home'||key==='all')homeView();else gridView(NAV.find(n=>n[0]===key)?.[1].replace(/^\S+\s/,'')||key,posts);
 window.scrollTo(0,0);document.querySelector('main').scrollTop=0;
}
function card(p){return `<button class="card" onclick="openPost(${p.id})"><span class="thumb"><img loading="lazy" src="${imgOf(p)}" onerror="this.src='assets/mountain.jpg'"><span class="chip">${catOf(p)}</span></span><span class="cb"><h3>${esc(p.title.rendered)}</h3><small>🕘 ${ago(p.date)}</small></span></button>`}
function homeView(){
 slideIdx=0;const hero=posts.slice(0,5),latest=posts.slice(5,13),trend=posts.slice(0,5);
 $('#view').innerHTML=`<div class="home-grid"><section>
  <div class="hero" id="hero"></div>
  <div class="sec-head"><h2>Latest News</h2><button onclick="go('top')">View All →</button></div>
  <div class="grid">${latest.map(card).join('')}</div></section>
  <aside class="rail">
   <div class="rail-card"><h3 style="display:flex;justify-content:space-between">((•)) Live TV <button style="color:var(--red);font-size:14px" onclick="go('live')">Watch Now →</button></h3>
    <div class="live-card" onclick="go('live')"><img src="assets/mountain.jpg"><div class="play"><i>▶</i></div></div></div>
   <div class="rail-card"><h3>🔥 Trending Now</h3><div class="trend">${trend.map((p,i)=>`<button onclick="openPost(${p.id})"><b>${i+1}</b><span>${esc(p.title.rendered)}</span></button>`).join('')}</div></div>
   <button class="watch" onclick="go('live')"><span class="yt">▶️</span><span><h3>Watch Latest Videos</h3><p>News • Ground Reports • Special Shows</p></span><span style="margin-left:auto;font-size:24px">›</span></button>
  </aside></div>`;
 window._hero=hero;showSlide(0);
 clearInterval(slideTimer);slideTimer=setInterval(()=>showSlide((slideIdx+1)%hero.length),5000);
}
function showSlide(i){const hero=window._hero||[];if(!hero.length)return;slideIdx=(i+hero.length)%hero.length;const p=hero[slideIdx];
 $('#hero').innerHTML=`<img src="${imgOf(p)}" onerror="this.src='assets/mountain.jpg'"><div class="ov"><span class="chip">Top Story</span>
 <h2>${esc(p.title.rendered)}</h2><p>${esc(p.excerpt?.rendered).slice(0,180)}…</p>
 <div class="hero-meta"><span class="avatar">A</span><b>Abotani TV</b><span>• ${ago(p.date)}</span>
 <button class="btn red" style="padding:8px 18px" onclick="openPost(${p.id})">Read Story</button></div></div>
 <div class="slider-dots">${hero.map((_,j)=>`<i class="${j===slideIdx?'on':''}"></i>`).join('')}</div>
 <div class="slider-nav"><button onclick="showSlide(slideIdx-1)">‹</button><button onclick="showSlide(slideIdx+1)">›</button></div>`}
function gridView(title,list){$('#view').innerHTML=`<div class="sec-head" style="margin-top:4px"><h2>${title}</h2></div><div class="grid wide">${list.map(card).join('')}</div>`}
function listView(title,list,empty){
 if(!list.length){$('#view').innerHTML=`<div class="empty"><h2>${title}</h2><p>${empty}</p><br><button class="btn red" onclick="go('home')">Home par jayein</button></div>`;return}
 $('#view').innerHTML=`<div class="sec-head" style="margin-top:4px"><h2>${title}</h2></div><div class="grid wide">${list.map(p=>card(p)).join('')}</div>`;
 window._local=list;
}
function liveView(){clearInterval(slideTimer);
 $('#view').innerHTML=`<div class="sec-head" style="margin-top:4px"><h2>Live TV & Videos</h2></div>
 <div style="max-width:980px;margin:auto"><div style="position:relative;padding-top:56.25%;border-radius:20px;overflow:hidden;background:#000">
 <iframe src="https://www.youtube.com/embed?listType=search&list=Abotani+TV+Northeast+news&rel=0" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen allow="autoplay;encrypted-media"></iframe></div>
 <p style="color:var(--muted);margin:16px 0">Abotani TV ke latest videos aur ground reports.</p>
 <button class="btn red" onclick="window.open('https://www.youtube.com/results?search_query=Abotani+TV','_blank')">YouTube par kholen ↗</button></div>`}
/* ---------- article ---------- */
async function openPost(id){
 clearInterval(slideTimer);$('#view').innerHTML='<div class="loading">Loading story…</div>';
 let p=posts.find(x=>x.id===id)||(window._local||[]).find(x=>x.id===id)||store.get('atv_saved',[]).find(x=>x.id===id);
 if(!p||!p.content){try{p=await api('posts/'+id+'?_embed=1')}catch(e){toast('Story load nahi hui');return}}
 currentPost=p;
 const hist=store.get('atv_history',[]).filter(x=>x.id!==p.id);hist.unshift(slim(p));store.set('atv_history',hist.slice(0,30));
 const saved=store.get('atv_saved',[]).some(x=>x.id===p.id);
 const related=posts.filter(x=>x.id!==p.id).slice(0,4);
 $('#view').innerHTML=`<article class="article" id="article">
  <button class="btn ghost" onclick="go('home')">← Back</button>
  <h1>${esc(p.title.rendered)}</h1>
  <div class="meta"><span class="chip">${catOf(p)}</span><span>Abotani TV</span><span>${new Date(p.date).toLocaleString('en-IN')}</span><span>${ago(p.date)}</span></div>
  <img class="hero-img" src="${imgOf(p)}" onerror="this.src='assets/mountain.jpg'">
  <div class="tools">
   <button onclick="setFont(-1)">A−</button><button onclick="setFont(1)">A+</button>
   <button id="readBtn" onclick="toggleReading()">📖 Reading Mode</button>
   <button id="ttsBtn" onclick="toggleTTS()">🔊 Listen</button>
   <button id="saveBtn" class="${saved?'on':''}" onclick="toggleSave()">${saved?'🔖 Saved':'🔖 Save'}</button>
   <button onclick="sharePost()">↗ Share</button>
   <button onclick="window.open('https://wa.me/?text=${encodeURIComponent(esc(p.title.rendered)+' '+p.link)}','_blank')">WhatsApp</button>
   <button onclick="window.print()">🖨 Print</button>
   <button onclick="window.open('${p.link}','_blank')">Website ↗</button>
  </div>
  <div class="content" id="content" style="font-size:${fontSize}px">${p.content?.rendered||esc(p.excerpt?.rendered)}</div>
  ${related.length?`<div class="sec-head"><h2>Related News</h2></div><div class="grid">${related.map(card).join('')}</div>`:''}
 </article>`;
 document.querySelector('main').scrollTop=0;
}
const slim=p=>({id:p.id,date:p.date,link:p.link,title:p.title,excerpt:p.excerpt,content:p.content,_embedded:p._embedded});
function setFont(d){fontSize=Math.min(26,Math.max(15,fontSize+d));$('#content').style.fontSize=fontSize+'px'}
function toggleReading(){const a=$('#article');a.classList.toggle('reading');$('#readBtn').classList.toggle('on',a.classList.contains('reading'))}
function toggleTTS(){if(speechSynthesis.speaking){speechSynthesis.cancel();$('#ttsBtn').textContent='🔊 Listen';return}
 const u=new SpeechSynthesisUtterance(esc(currentPost.title.rendered)+'. '+esc(currentPost.content?.rendered).slice(0,3500));
 u.lang=prefs.lang==='hi'?'hi-IN':'en-IN';u.onend=()=>$('#ttsBtn').textContent='🔊 Listen';
 speechSynthesis.speak(u);$('#ttsBtn').textContent='⏹ Stop'}
function toggleSave(){let s=store.get('atv_saved',[]);const has=s.some(x=>x.id===currentPost.id);
 s=has?s.filter(x=>x.id!==currentPost.id):[slim(currentPost),...s];store.set('atv_saved',s);
 $('#saveBtn').textContent=has?'🔖 Save':'🔖 Saved';$('#saveBtn').classList.toggle('on',!has);
 toast(has?'Saved se hataya':'Saved — offline bhi padh sakte hain')}
async function sharePost(){const data={title:esc(currentPost.title.rendered),url:currentPost.link};
 if(navigator.share){try{await navigator.share(data);return}catch{}}
 await navigator.clipboard.writeText(data.title+' '+data.url);toast('Link copy ho gaya')}
/* ---------- settings ---------- */
function settingsView(){
 $('#view').innerHTML=`<div class="sec-head" style="margin-top:4px"><h2>Settings</h2></div><div class="settings">
 <div class="set-row"><div><b>Language / Bhasha</b><p>English (abotanitv.in) ya Hindi (hindi.abotanitv.in)</p></div>
  <select id="setLang"><option value="en" ${prefs.lang==='en'?'selected':''}>English</option><option value="hi" ${prefs.lang==='hi'?'selected':''}>Hindi</option></select></div>
 <div class="set-row"><div><b>Dark Mode</b><p>Premium dark look ya light look</p></div><button class="toggle ${prefs.theme==='dark'?'on':''}" id="setTheme"><i></i></button></div>
 <div class="set-row"><div><b>Breaking Notifications</b><p>Nayi badi khabar par alert</p></div><button class="toggle ${prefs.notify?'on':''}" id="setNotify"><i></i></button></div>
 <div class="set-row"><div><b>City (Weather)</b><p>Weather widget ka sheher</p></div>
  <select id="setCity">${Object.keys(CITIES).map(c=>`<option ${c===prefs.city?'selected':''}>${c}</option>`).join('')}</select></div>
 <div class="set-row"><div><b>Interests</b><p>${prefs.cats.join(', ')||'Koi interest select nahi'}</p></div>
  <button class="btn ghost" onclick="redoOnboard()">Dobara chunein</button></div>
 <div class="set-row"><div><b>Clear History</b><p>Reading history mita dein</p></div>
  <button class="btn ghost" onclick="localStorage.removeItem('atv_history');toast('History clear ho gayi')">Clear</button></div>
 <div class="set-row"><div><b>About Abotani TV</b><p>Voice of the Northeast. Founder & Chairman-cum-Managing Director: Dr. Tony Koyu. Editor: Keshav Pathak. Version 1.0.0</p></div>
  <button class="btn red" onclick="window.open('https://abotanitv.in','_blank')">Website ↗</button></div></div>`;
 $('#setLang').onchange=e=>{prefs.lang=e.target.value;savePrefs();toast('Language badal gayi');go('home')};
 $('#setCity').onchange=e=>{prefs.city=e.target.value;savePrefs();loadWeather();toast('City: '+prefs.city)};
 $('#setTheme').onclick=e=>{prefs.theme=prefs.theme==='dark'?'light':'dark';applyTheme();savePrefs();settingsView()};
 $('#setNotify').onclick=async()=>{prefs.notify=!prefs.notify;if(prefs.notify&&Notification.permission==='default')await Notification.requestPermission();savePrefs();settingsView()};
}
function redoOnboard(){$('#app').classList.add('hidden');$('#onboard').classList.remove('hidden');obStep=2;renderOB()}
function savePrefs(){store.set('atv_prefs',prefs)}
function applyTheme(){document.body.classList.toggle('light',prefs.theme==='light')}
/* ---------- search ---------- */
function openSearch(){$('#searchOverlay').classList.remove('hidden');$('#searchInput').focus()}
function closeSearch(){$('#searchOverlay').classList.add('hidden')}
$('#searchBtn').onclick=openSearch;
$('#searchOverlay').onclick=e=>{if(e.target.id==='searchOverlay')closeSearch()};
let searchT;$('#searchInput').oninput=e=>{clearTimeout(searchT);const q=e.target.value.trim();
 if(q.length<2){$('#searchResults').innerHTML='';return}
 searchT=setTimeout(async()=>{$('#searchResults').innerHTML='<p style="color:var(--muted);padding:10px">Searching…</p>';
  try{const r=await api('posts?_embed=1&per_page=12&search='+encodeURIComponent(q));posts=[...r,...posts];
   $('#searchResults').innerHTML=r.length?r.map(p=>`<button onclick="closeSearch();openPost(${p.id})"><img src="${imgOf(p)}" onerror="this.src='assets/mountain.jpg'"><span><b>${esc(p.title.rendered)}</b><br><small style="color:var(--muted)">${catOf(p)} • ${ago(p.date)}</small></span></button>`).join(''):'<p style="padding:10px;color:var(--muted)">Kuch nahi mila.</p>';
  }catch{$('#searchResults').innerHTML='<p style="padding:10px">Search fail — internet check karein.</p>'}},350)};
document.addEventListener('keydown',e=>{
 if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}
 if(e.key==='Escape')closeSearch();
 if(e.key==='ArrowRight'&&window._hero)showSlide(slideIdx+1);
 if(e.key==='ArrowLeft'&&window._hero)showSlide(slideIdx-1);
});
$('#themeBtn').onclick=()=>{prefs.theme=prefs.theme==='dark'?'light':'dark';applyTheme();savePrefs()};
$('#bell').onclick=async()=>{if(Notification.permission==='default')await Notification.requestPermission();
 toast(prefs.notify?'Breaking alerts ON hain':'Alerts OFF hain — Settings se on karein');$('#bellDot').style.display='none'};
/* ---------- weather / ticker / refresh ---------- */
async function loadWeather(){const[lat,lon]=CITIES[prefs.city]||CITIES.Itanagar;
 try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`);const d=await r.json();
  const code=d.current.weather_code,icon=code===0?'☀️':code<3?'⛅':code<50?'☁️':code<70?'🌧️':'⛈️';
  $('#weather').textContent=`${icon} ${prefs.city} ${Math.round(d.current.temperature_2m)}°C`;
 }catch{$('#weather').textContent='🌡️ '+prefs.city}}
async function refreshTicker(notify){
 try{const t=await fetchPosts('all',8);$('#tickText').textContent=t.map(p=>esc(p.title.rendered)).join('   •   ');
  if(topId&&t[0]&&t[0].id!==topId){$('#bellDot').style.display='block';
   if(notify&&prefs.notify&&Notification.permission==='granted')new Notification('Abotani TV — Breaking',{body:esc(t[0].title.rendered),icon:'assets/logo.png'})}
  if(t[0])topId=t[0].id;
 }catch{}}
function startApp(){
 $('#app').classList.remove('hidden');applyTheme();buildNav();loadWeather();refreshTicker(false);go('home');
 setInterval(()=>refreshTicker(true),5*60*1000);
 if(prefs.notify&&Notification.permission==='default')Notification.requestPermission();
}
/* boot */
applyTheme();
const DEMO=new URLSearchParams(location.search).get('demo');
if(DEMO){prefs.onboarded=true}
setTimeout(()=>{const s=$('#splash');s.style.opacity=0;setTimeout(()=>{s.remove();
 if(prefs.onboarded){startApp();if(DEMO==='article')setTimeout(()=>posts[0]&&openPost(posts[0].id),3500)}else{$('#onboard').classList.remove('hidden');renderOB()}},600)},1700);
