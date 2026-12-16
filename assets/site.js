(() => {
'use strict';
const $=(s,n=document)=>n.querySelector(s), $$=(s,n=document)=>Array.from(n.querySelectorAll(s));
const root=document.body.dataset.root+'assets/', media=root+'media/';
const icons=$('#icons').content, ic=name=>$('.i-'+name,icons).outerHTML;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const modal=$('#modal'), content=$('#content'), scenes=$$('.scene'), figures=JSON.parse($('#figures').textContent);
const nav=$('#nav'), menu=$('#burger'), navLinks=$$('a',nav);
const rail=$('#rail'), auto=$('#auto'), viewAll=$('[data-do=all]');
const deployed=/^https?:$/.test(location.protocol) && !/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
function publicUrl(){
 const url=new URL(location.href);
 url.search='';url.pathname=url.pathname.replace(/index\.html$/,'');
 if(url.hash && !document.getElementById(url.hash.slice(1))&&!/^#(pair|replay-[a-z]+|watch|figure-[1-7]|demos-(tools|dialogue|repair|two|limit)|sensor-(cool|hot|drawer)-\d{1,2})$/.test(url.hash))url.hash='';
 return url.href;
}
let paused=motion.matches||navigator.connection?.saveData===true, expanded=false;

let gallery=scenes.slice();
let index=0,kind='',dispose=()=>{},previousHash='',restoreFocus;
const setNav=open=>{
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
};
menu.onclick=()=>setNav(!nav.classList.contains('open'));
document.addEventListener('click',event=>{if(!menu.contains(event.target))setNav(false)});
document.addEventListener('keydown',event=>{
  if(!modal.open){
    if(event.key==='Escape'&&nav.classList.contains('open')){setNav(false);menu.focus()}
    return;
  }
  if(['VIDEO','INPUT','TEXTAREA'].includes(event.target.tagName) || event.metaKey||event.altKey||event.ctrlKey)return;
  if(event.key==='ArrowRight')change(1);
  if(event.key==='ArrowLeft')change(-1);
});
// Navigation
const jump=$('#contents-toggle'),chapterList=$('#jump-links'),articleLinks=$$('a',chapterList);
const narrow=matchMedia('(max-width:1020px)');
const targets=new Map([...navLinks,...articleLinks].map(a=>[a,$(a.hash)]));
const txt=(s,msg)=>{const el=$(s);if(el.textContent!==String(msg))el.textContent=msg};
const setJump=on=>{
 jump.setAttribute('aria-expanded',String(on));
 chapterList.classList.toggle('open',on);
};
jump.onclick=()=>{if(narrow.matches)setJump(!chapterList.classList.contains('open'))};
document.addEventListener('click',e=>{if(!jump.contains(e.target))setJump(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&chapterList.classList.contains('open')){setJump(false);jump.focus()}
});
let navFrame;
function updateNav(){
 cancelAnimationFrame(navFrame);
 navFrame=requestAnimationFrame(()=>{
  const end=document.documentElement.scrollHeight-innerHeight;
  const atEnd=scrollY>=end-4;
  for(const links of [navLinks,articleLinks]){
   const active=atEnd?links.at(-1):links.filter(a=>targets.get(a).getBoundingClientRect().top<=Math.min(234,innerHeight*.33)).at(-1)||links[0];
   for(const a of links){
    if(a===active){
     if(!a.hasAttribute('aria-current')){
      a.setAttribute('aria-current','location');
      if(links===articleLinks){
        txt('#current-chapter',a.lastChild.textContent);
        if(!narrow.matches){
         const panel=$('.sidenav-core'),p=panel.getBoundingClientRect(),r=a.getBoundingClientRect();
         if(r.top<p.top+32 || r.bottom>p.bottom-15)panel.scrollTop+=r.top-p.top-p.height*.5;
        }
      }
     }
    }else a.removeAttribute('aria-current')
   }
  }
  $('#progress').style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,end)))+')';
 })
}
function syncJump(){
 if(narrow.matches)jump.removeAttribute('disabled');else jump.disabled=true;
 setJump(false);updateNav();
}
syncJump();narrow.addEventListener('change',syncJump);
addEventListener('scroll',updateNav,{passive:true});
addEventListener('load',updateNav);
document.addEventListener('toggle',updateNav,true);
function choose(attr,cb){
 const controls=$$('[data-'+attr+']');
 const apply=(val,fromUser=false)=>{
  for(const b of controls)b.setAttribute('aria-pressed',String(val===b.getAttribute('data-'+attr)));
  cb(val,fromUser);
 };
 for(const b of controls)b.onclick=()=>apply(b.getAttribute('data-'+attr),true);
 return apply;
}
function arrangeScenes(){
 // The last failure stands alone after the twelve successful demonstrations.
 for(const card of gallery){
  const solo=gallery.length===1||(expanded&&card.dataset.group==='limit');
  card.classList.toggle('compare-frames',solo||gallery.length===2);
  card.classList.toggle('solo',solo);
 }
}
function updateRailControls(){
 const fits=rail.scrollWidth<=rail.clientWidth+4;
 $('.rail-section').classList.toggle('no-scroll',fits||expanded);
 viewAll.hidden=!expanded&&fits;
 for(const arrow of $$('[data-do=next],[data-do=prev]'))arrow.hidden=expanded||fits;
 auto.hidden=!gallery.length;
}
function filterScenes(group,fromUser=false){
 if(expanded)more();
 gallery=scenes.filter(item=>group==='all'||item.dataset.group===group);
 $('#tool-task').hidden=group!=='tools';
 rail.dataset.scope=group;
 rail.dataset.count=gallery.length;
 for(const item of scenes)item.hidden=!gallery.includes(item);
 arrangeScenes();
 for(const b of $$('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===group));
 rail.scrollLeft=0;
 $('span',viewAll).textContent='View all '+gallery.length;
 if(fromUser){
   const hash=group==='all'?'#demos':'#demos-'+group;
   if(location.hash!==hash)try{history.replaceState(null,'',hash)}catch{}
 }
 railProgress();updateRailControls();refresh();updateNav();
}
choose('filter',filterScenes);
function openCollection(hash){
 const key=hash==='#demos'?'all':hash.slice('#demos-'.length);
 const chip=$$('[data-filter]').find(node=>node.dataset.filter===key);
 if(!chip)return;
 filterScenes(key);
 requestAnimationFrame(()=>{
   const bar=chip.parentElement;
   if(bar.scrollWidth>bar.clientWidth){
     bar.scrollLeft+=chip.getBoundingClientRect().left-bar.getBoundingClientRect().left+(chip.offsetWidth-bar.clientWidth)/2;
   }
   $('#demos').scrollIntoView({block:'start',behavior:'instant'});
 });
}
viewAll.addEventListener('click',()=>requestAnimationFrame(updateRailControls));
addEventListener('resize',updateRailControls);
requestAnimationFrame(updateRailControls);
const episodeData=JSON.parse($('#episodes').textContent);

// Silent previews start only while on screen.
const visible=new Set();
const safePlay=v=>{v.muted=true;const p=v.play();if(p)p.catch(()=>{})};
function refresh(){
  const stop=paused||modal.open||document.hidden;
  auto.classList.toggle('paused',paused);
  auto.setAttribute('aria-label',paused?'Play previews':'Pause previews');
  auto.title=auto.getAttribute('aria-label');
  let count=0;
  for(const scene of scenes){
    const v=$('video',scene);
    if(!stop&&!scene.hidden&&visible.has(scene)&&count< (innerWidth<741?3:6)){
      count++;
      if(!v.hasAttribute('src')){
        v.addEventListener('playing',()=>v.classList.add('ready'),{once:true});
        v.setAttribute('src',scene.getAttribute('href'));
      }
      if(v.paused)safePlay(v);
    }else if(!v.paused)v.pause();
  }
  document.dispatchEvent(new Event('refresh-media'));
}
const intersection=new IntersectionObserver(entries=>{
  for(const entry of entries){
    
    const s=entry.target.closest('.scene');
    if(entry.isIntersecting&&entry.intersectionRatio>.18)visible.add(s);else visible.delete(s)
  }
  refresh()
},{threshold:[0,.18,.33]});
scenes.forEach(s=>intersection.observe($('.scene-pic',s)));
document.addEventListener('visibilitychange',refresh);
motion.addEventListener('change',e=>{paused=e.matches;refresh()});
auto.onclick=()=>{paused=!paused;refresh()};
function railProgress(){
 const line=$('.track i'), progress=rail.clientWidth/rail.scrollWidth;
 line.style.width=progress*100+'%';
 line.style.left=Math.min(1-progress,Math.max(0,rail.scrollLeft/rail.scrollWidth))*100+'%';
}
function railMove(direction){
 if(gallery.length<2)return;
 const card=gallery[1].offsetLeft-gallery[0].offsetLeft;
 const amount=card*Math.max(1,Math.round(rail.clientWidth/card));
 const last=rail.scrollWidth-rail.clientWidth;
 let next=rail.scrollLeft+amount*direction;
 if(rail.scrollLeft>=last-3&&direction===1)next=0;
 if(rail.scrollLeft<3&&direction===-1)next=last;
 rail.scrollTo({left:next,behavior:motion.matches?'instant':'smooth'});
}
/* filter */
function more(){
  expanded=!expanded;
  viewAll.setAttribute('aria-expanded',String(expanded));
  $('span',viewAll).textContent=expanded?'Show fewer':'View all '+gallery.length;
  rail.classList.toggle('full',expanded);
  arrangeScenes();
  $('#demos').classList.toggle('expanded',expanded);
  rail.scrollLeft=0;
  railProgress(); updateNav();
}
rail.addEventListener('scroll',railProgress,{passive:true});railProgress();
addEventListener('resize',()=>{railProgress();updateNav();if(innerWidth>830)setNav(false)});
refresh();
let toastTimer;
function toast(text){
  const node=$('#toast');
  if(modal.open&&node.parentElement!==modal)modal.append(node);
  else if(!modal.open&&node.parentElement===modal)document.body.append(node);
  node.textContent=text;node.classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>node.classList.remove('show'),2400);
}
async function copy(text,btn,done){
 let ok=false;
 try{await navigator.clipboard.writeText(text);ok=true}catch{
   const tmp=document.createElement('textarea');
   tmp.value=text;tmp.style='position:fixed;top:0;left:0;opacity:0';
   (modal.open?modal:document.body).append(tmp);tmp.select();
   try{ok=document.execCommand('copy')}catch{}tmp.remove();
 }
 if(!ok){
   if(!modal.open){const range=document.createRange();range.selectNodeContents($('#bib'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}
   else window.prompt('Copy this text',text);
   toast('Copy the selected text manually.');return;
 }
 if(btn){
   const initial=btn.innerHTML;
   btn.innerHTML=ic('check')+' '+'Copied';btn.disabled=true;
   setTimeout(()=>{btn.innerHTML=initial;btn.disabled=false},1800);
 }
 toast(done);
}
function linkButton(){
 return deployed?'<button class="textlink" data-do="copylink">'+ic('link')+'Copy link'+'</button>':'';
}
function show(type,title,html,hash='',pos=''){
  dispose();dispose=()=>{};
  if(!modal.open){
    restoreFocus=document.activeElement;
    previousHash=/^#(replay-|figure-|watch|pair)/.test(location.hash)?'':location.hash;
    
  }
  content.querySelectorAll('video').forEach(v=>v.pause());
  kind=type;
  modal.dataset.kind=type;
  $('#dialog-title').textContent=title;
  $('#count').textContent=pos;
  $('.dialog-foot').hidden=!pos;
  content.innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  if(hash && hash!==location.hash){
    try{history.replaceState(null,'',hash)}catch{}
    
  }
  refresh();
}
modal.addEventListener('close',()=>{
  dispose();dispose=()=>{};content.querySelectorAll('video').forEach(v=>v.pause());content.replaceChildren();
  if(/^#(replay-|figure-|watch|pair)/.test(location.hash)){
    try{history.replaceState(null,'',previousHash||location.pathname+location.search)}catch{}
    
  }
  kind='';
  if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true});
  refresh();
  if($('#toast').parentElement===modal)document.body.append($('#toast'));
});
modal.addEventListener('click',event=>{
 if(event.target===modal){const r=modal.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close()}
});
function openDemo(n){
 index=(n+scenes.length)%scenes.length;
 if(!gallery.includes(scenes[index]))filterScenes('all');
 const item=scenes[index],{cue,story,sim,request,reply}=item.dataset;
 const title=$('.scene-caption span',item).textContent;
 const desc=cue==='rotation'?'Failed trial':'Simulation';
 const last=cue==='drawer'?'<b>Reopen subgoal · Recorded tool call</b><code>'+escape(recordedCall(episodeData.drawer.call))+'</code>':'';
 const url=item.getAttribute('href');
 const raw='<video class="'+(sim.startsWith('RoboTwin')?'twin':'')+'" controls playsinline muted autoplay poster="'+media+cue+'.jpg" src="'+url+'" aria-label="'+escape(title)+'"></video>';
 show('demo',title,'<div class="clip-detail">'+raw+'<div class="clip-story"><div class="mono">'+sim+' · '+desc+'</div><p>'+escape(story)+'</p><div class="transcript" lang="en"><b>'+'Instruction'+'</b>'+escape(request)+(reply?'<b>'+'Model reply'+'</b>“'+escape(reply)+'”':'')+last+'</div><small>'+'Recorded simulation. Playback omits model waiting time.'+'</small>'+linkButton()+'</div></div>','#replay-'+cue,gallery.length>1?(gallery.indexOf(item)+1)+' / '+gallery.length:'');
 if(cue==='cool'||cue==='hot'){
  const button=document.createElement('button');
  button.type='button';button.className='textlink compare-shortcut';button.dataset.do='pair';
  button.textContent='Compare both temperatures';
  $('.clip-story small').after(button);
 }
 safePlay($('video',content));
}
function openFigure(n){
 index=(n+figures.length)%figures.length;
 const fig=figures[index];
 show('figure','Fig. '+fig.n+' · '+fig.title,
 '<div class="lightbox"><img alt="'+escape(fig.title)+'" src="'+root+'paper/fig'+fig.n+'.png" tabindex="0" role="button" aria-label="'+'Toggle image zoom'+'" aria-pressed="false"></div><div class="utility-links"><a class="textlink" target="_blank" rel="noopener" href="'+root+'paper/Unified-RUA.pdf#page='+fig.p+'">'+'Paper, page '+fig.p+ic('arrow')+'</a>'+linkButton()+'</div>','#figure-'+fig.n,fig.n+' / '+figures.length);
 const img=$('img',content);
 img.onclick=()=>img.setAttribute('aria-pressed',String(img.parentElement.classList.toggle('big')));
 img.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();img.click()}};
}
function change(dir){
 if(kind==='demo'&&gallery.length>1){const i=gallery.indexOf(scenes[index]);openDemo(scenes.indexOf(gallery[(i+dir+gallery.length)%gallery.length]))}
 if(kind==='figure')openFigure(index+dir);
}
function openPair(){
 const column=(id,caption)=>'<figure><figcaption>'+caption+'</figcaption><video playsinline muted preload="auto" poster="'+media+id+'.jpg" aria-label="'+caption+'" src="'+media+id+'.mp4"></video><p>“'+escape($('#demo-'+id).dataset.reply)+'”</p></figure>';
 show('pair','Same image, different readings',
  '<div class="paired">'+column('cool','24°C → Stove')+column('hot','185°C → Plate')+
  '</div><div class="pair-ctrl"><button class="circle" id="togglePair"></button><input type="range" id="scrub" min="0" max="6.4" step="0.01" value="0" aria-label="'+'Seek both replays'+'"><span class="mono" id="elapsed"></span><button class="circle" id="repeatPair" aria-label="'+'Replay'+'">'+ic('replay')+'</button></div><div class="footnote">'+'Both simulations start with identical RGB inputs. Motion playback omits inference waits. The shorter recording holds on its final frame.'+' '+linkButton()+'</div>','#pair');
 const [a,b]=$$('.paired video'), toggle=$('#togglePair'), scrub=$('#scrub'), time=$('#elapsed');
 let raf=0,drag=false,wasPlaying=false;
 function render(){
   if(!drag)scrub.value=a.currentTime;
   time.textContent=a.currentTime.toFixed(1)+' / 6.4 s';
   const symbol=a.ended?'replay':a.paused?'play':'pause';
   if(toggle.dataset.shown!==symbol){
     toggle.dataset.shown=symbol;toggle.innerHTML=ic(symbol);
     toggle.setAttribute('aria-label',a.paused?'Play both':'Pause both');
   }
   if(!drag&&!a.paused&&!b.seeking&&b.readyState>=2&&a.currentTime<b.duration&&Math.abs(a.currentTime-b.currentTime)>.11)b.currentTime=a.currentTime;
   raf=requestAnimationFrame(render);
 }
 function seek(t){a.currentTime=t;b.currentTime=Math.min(t,b.duration||5.4)}
 function playBoth(){if(a.ended)seek(0);safePlay(a);if(a.currentTime<(b.duration||5.4))safePlay(b)}
 function stop(){a.pause();b.pause()}
 function reset(){seek(0);playBoth()}
 toggle.onclick=()=>a.paused?playBoth():stop();
 $('#repeatPair').onclick=reset;
 scrub.onpointerdown=()=>{drag=true;wasPlaying=!a.paused;stop()};
 scrub.oninput=()=>{seek(+scrub.value)};
 const settle=()=>{if(drag){drag=false;if(wasPlaying)playBoth()}};
 scrub.onchange=settle;scrub.onpointerup=settle;scrub.onpointercancel=settle;scrub.onblur=settle;
 a.onended=()=>{b.pause();b.currentTime=b.duration||5.4};
 render();playBoth();
 dispose=()=>{cancelAnimationFrame(raf);stop()};
}
function share(){
 const link=deployed?'<button class="btn small" data-do="copylink">'+ic('link')+'Copy link'+'</button>':'';
 const native=deployed&&navigator.share?'<button class="btn small" data-do="native">'+ic('share')+'Share'+'</button>':'';
 const filePreview=location.protocol==='file:';
 const local=deployed?'':filePreview?'Open a project cover in a new tab to save it.':'Download a project cover.';
 const cover='social.jpg';
 const files=[[cover,'Wide cover'],['social-portrait.jpg','3:4 cover']];
 const links=files.map(([file,label])=>{
  const delivery=filePreview?'target="_blank" rel="noopener"':'download="Unified-RUA-'+file+'"';
  return '<a class="btn small" '+delivery+' href="'+root+file+'">'+ic(filePreview?'arrow':'download')+label+'</a>';
 }).join('');
 show('share','Share Unified-RUA','<div class="share-box"><img src="'+root+cover+'" width="1200" height="630" style="height:auto" alt="Unified-RUA"><p>'+local+'</p><div class="share-actions">'+native+link+links+'</div></div>');
 if(deployed && typeof window.qrcode==='function'){
  const qr=window.qrcode(0,'M');qr.addData(publicUrl());qr.make();
  const row=$('.share-box p');
  row.className='qr-row';
  row.innerHTML=qr.createSvgTag({cellSize:4,margin:16,scalable:true,alt:'QR code for this page'})+
   '<span><b>'+'Scan to open on your phone'+'</b><small>'+escape(publicUrl())+'</small></span>';
 }
}
const actions={
 prev:()=>railMove(-1),next:()=>railMove(1),all:more,share,
 pair:openPair,
 compareClips:openPair,
 close:()=>modal.close(),back:()=>change(-1),forward:()=>change(1),
 copy:b=>copy($('#bib').textContent,b,'BibTeX copied'),
 copylink:b=>copy(publicUrl(),b,'Link copied'),
 native:()=>navigator.share({title:document.title,url:publicUrl()}).catch(e=>{if(e.name!=='AbortError')toast('Use Copy link instead.')})
};
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-do],[data-cue],[data-open],[data-fig]');
 if(!b||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(b.dataset.cue)openDemo(scenes.indexOf(b));
 else if(b.dataset.open)openDemo(scenes.findIndex(a=>a.dataset.cue===b.dataset.open));
 else if(b.dataset.fig)openFigure(+b.dataset.fig-1);
 else actions[b.dataset.do]?.(b);
});
function deepLink(){
 
 let hash=location.hash;
 if(hash==='#replay-bell'||hash==='#replay-shake'){
  hash='#demos-two';
  try{history.replaceState(null,'',hash)}catch{}
 }
 const clip=scenes.findIndex(s=>hash==='#replay-'+s.dataset.cue);
 if(clip>=0)openDemo(clip);
 else if(/^#figure-[1-7]$/.test(hash))openFigure(Number(hash.slice(-1))-1);
 else if(hash==='#pair')openPair();
 else{
   if(modal.open)modal.close();
   if(hash==='#demos'||hash.startsWith('#demos-'))openCollection(hash);
 }
}
// Compare recorded motions automatically in view, holding final frames briefly before looping.
(function(){
 const root=$('#decision'),runs=$$('.decision-run',root),clips=runs.map(el=>$('video',el));
 const [long,short]=clips,button=$('#play-decision'),legend=$('.decision-legend',root),bar=$('.decision-time',root);
 let status='initial',frame=0,round=0,loopTimer=0,userPaused=false,inView=false;
 function setStatus(value){
  if(value===status)return;
  status=value;
  const active=value==='playing',complete=value==='complete';
  const label=active?'Pause both':complete?'Replay both':value==='paused'?'Resume both':'Play both';
  button.innerHTML=ic(active?'pause':complete?'replay':'play')+'<span>'+label+'</span>';
  button.setAttribute('aria-label',label+' simulations');
  bar.hidden=!(active||value==='paused');
  legend.hidden=!bar.hidden;
  root.dataset.playback=status;
 }
 function stop(next='paused',manual=false){
  if(manual)userPaused=true;
  clearTimeout(loopTimer);
  round++;
  cancelAnimationFrame(frame);
  for(const v of clips)v.pause();
  if(next==='complete'){
   runs.forEach(el=>el.classList.add('complete'));
   if(!userPaused&&!motion.matches&&inView&&!modal.open&&!document.hidden){
    loopTimer=setTimeout(()=>{if(!userPaused&&inView&&!modal.open&&!document.hidden)play(false)},2200);
   }
  }
  setStatus(next);
 }
 function paint(){
  if(status!=='playing')return;
  if(long.ended){stop('complete',false);return}
  if(long.duration>0)bar.style.setProperty('--played',Math.min(1,long.currentTime/long.duration));
  if(short.ended)runs[1].classList.add('complete');
  else if(!short.seeking&&short.readyState>=2&&long.currentTime<short.duration&&Math.abs(long.currentTime-short.currentTime)>.14)short.currentTime=long.currentTime;
  frame=requestAnimationFrame(paint);
 }
 async function play(manual=false){
  if(manual)userPaused=false;
  clearTimeout(loopTimer);
  const ticket=++round,startAt=status==='paused'?long.currentTime:0;
  if(status!=='paused'){
   runs.forEach(el=>el.classList.remove('complete','has-frame'));
   for(const v of clips)if(v.readyState)v.currentTime=0;
   bar.style.setProperty('--played',0);
  }
  setStatus('playing');
  try{
   const active=clips.filter(v=>!Number.isFinite(v.duration)||startAt<v.duration);
   await Promise.all(active.map(v=>v.play()));
   if(ticket!==round)return;
   if(active.some(v=>Math.abs(v.currentTime-startAt)>.1)){
    for(const v of active)v.currentTime=startAt;
    await Promise.all(active.filter(v=>v.paused).map(v=>v.play()));
    if(ticket!==round)return;
   }
   runs.forEach(el=>el.classList.add('has-frame'));
   paint();
  }catch{
   if(ticket!==round)return;
   stop('complete',false);
   if(manual)toast('Playback unavailable. Both final frames are shown.');
  }
 }
 button.onclick=()=>status==='playing'?stop('paused',true):play(true);
 document.addEventListener('refresh-media',()=>{if(status==='playing'&&(modal.open||document.hidden))stop('paused',false)});
 new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;
  if(!inView&&status==='playing')stop('paused',false);
  else if(inView&&!userPaused&&!motion.matches&&status==='initial'&&!modal.open&&!document.hidden)play(false);
 },{threshold:0.25}).observe(root);
})();

// Figure 7, directional edit. The paths show directions, not measured coordinates.
(() => {
  const board=$('.direction-test');
  const buttons=$$('[data-direction-key]',board);
  const note=$('#direction-note');
  function emphasize(which){
    board.dataset.direction=which;
    for(const button of buttons){
      button.setAttribute('aria-pressed',String(which===button.dataset.directionKey));
    }
    note.textContent=which==='both'?'Predicted motion · Schematic':'Predicted motion to the '+which+' · Schematic';
  }
  for(const button of buttons){
    button.addEventListener('click',()=>{
      const next=button.dataset.directionKey;
      emphasize(board.dataset.direction===next?'both':next);
    });
  }
  board.addEventListener('keydown',event=>{
    if(event.key==='Escape')emphasize('both');
    if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const next=buttons[event.key==='ArrowLeft'?0:1];
    next.focus({preventScroll:true});
    emphasize(next.dataset.directionKey);
  });
})();

// Four operations per teaching stage. The recordings span multiple policy calls.
const steps=[
 {decision:'Think',from:0,to:0,times:[2.75,2.5,2.8,2.35],
  op:'Create subgoals',list:['current','pending','pending'],
  captions:['The bowl is on the table.','Think to plan the task.','Set three steps in order.','Save the plan for later.'],
  notes:[
   ['Read the task.','The VLM reads the instruction, camera views and arm state.'],
   ['Choose Think mode.','The first token tells the model to plan before moving.'],
   ['Create subgoals.','The agent breaks the task into grasping the bowl, placing it in the drawer and closing the drawer.'],
   ['Save the list.','The next turn can read the plan before the arm moves.']
  ],
  groups:[[],['<think>','Plan'],['Create subgoals','Tool result'],[]]},
 {decision:'Think',from:0,to:40,times:[3.1,2.85,3,3],
  op:'Update subgoals',list:episodeData.drawer.after,
  captions:['The bowl is still on the table.','Check the plan against the image.','Return to grasping.','Move toward the bowl.'],
  notes:[
   ['Spot the mismatch.','We marked the grasp complete on purpose. The bowl is still on the table.'],
   ['Check the image.','The agent notices the missed grasp and suggests moving forward.'],
   ['Correct the plan.','The agent makes “Grasp bowl” active again and puts “Place in drawer” on hold.'],
   ['Move forward.','The model appends the tool result to its cache and generates motion in the same turn.']
  ],
  groups:[[],['<think>','Move forward'],['Update subgoals','Tool result'],['<|box_start|>','q₁ … q₂₅','Motion']]},
 {decision:'Fast',from:40,to:104,times:[2.15,2.5,2.3,3.95],
  op:'Read subgoals',list:episodeData.drawer.after,
  captions:['The gripper is open.','Fast goes straight to action.','Keep the grasp active.','Grip and lift the bowl.'],
  notes:[
   ['Observe again.','The new camera view shows the open gripper approaching the bowl.'],
   ['Choose Fast mode.','The first token starts an action directly, skipping text generation.'],
   ['Keep the same goal.','Grasping is still active. No tool call is needed.'],
   ['Lift the bowl.','Each full motion chunk contains eight commands. A fresh observation guides the next chunk.']
  ],
  groups:[[],['<|box_start|>'],[],['q₁ … q₂₅','Motion']]},
 {decision:'Think',from:104,to:176,times:[2.3,2.35,2.6,4.35],
  op:'Update subgoals',list:['done','current','pending'],
  captions:['The bowl is in hand.','Think to verify the lift.','Move on to placement.','Lower the bowl inside.'],
  notes:[
   ['Check the grip.','The gripper has lifted the bowl. Grasping is still marked active.'],
   ['Recognize progress.','The agent chooses Think mode to check whether the grasp succeeded.'],
   ['Advance the plan.','The agent marks the grasp complete and activates placement.'],
   ['Place the bowl.','The arm carries the bowl into the open drawer and releases it.']
  ],
  groups:[[],['<think>','Check lift'],['Update subgoals','Tool result'],['<|box_start|>','q₁ … q₂₅','Motion']]},
 {decision:'Think',from:176,to:230,times:[2.2,2.4,2.5,3.55],
  op:'Update subgoals',list:['done','done','current'],
  captions:['The bowl is inside.','Think to check placement.','Move on to closing the drawer.','Push the drawer shut.'],
  notes:[
   ['Inspect the drawer.','The bowl is inside. The drawer is still open.'],
   ['Check placement.','The agent checks that it can safely close the drawer.'],
   ['Switch targets.','Placement is complete. The next target is the drawer.'],
   ['Close the drawer.','The arm pushes the drawer shut. The simulator confirmed success for this episode.']
  ],
  groups:[[],['<think>','Check placement'],['Update subgoals','Tool result'],['<|box_start|>','q₁ … q₂₅','Motion']]}
];
const walk=$('#walk'),walkClip=$('#flow-clip'),fx=$('#flow-image'),tog=$('#walk-toggle'),ways=$$('[data-way]');
const flowNodes=$$('.flow-node',walk),walkBeats=$$('[data-beat-select]',walk),walkStream=$('#walk-stream');
const walkEnd=steps.length*flowNodes.length-1;
const stageNames=['Plan','Repair','Grasp','Place','Close'];
let way=0,beat=0,walkTime=0,walkRAF=0,walkTick=0,walkVisible=false,walkSpeed=1,walkLoopTimer=0;
let running=!motion.matches&&!navigator.connection?.saveData;
let selectedMotion=false,clipUnavailable=false;
const walkPlayable=()=>running&&walkVisible&&!modal.open&&!document.hidden;
const walkIndex=()=>way*flowNodes.length+beat;
const walkDuration=()=>steps[way].times[beat];
const walkEnded=()=>walkIndex()===walkEnd&&walkTime>=walkDuration();
const toolLabels=new Set(['Create subgoals','Update subgoals','Reopen subgoal','Tool result']);
const tokenClass=token=>token.startsWith('q₁')||token.startsWith('<|')?'act':toolLabels.has(token)?'tool':token==='Motion'?'motion':'text';
function walkIcon(){
 const label=running?'Pause':walkEnded()?'Replay':'Play';
 if(tog.dataset.label!==label){
  tog.dataset.label=label;tog.setAttribute('aria-label',label+' walkthrough');
  tog.innerHTML=ic(running?'pause':walkEnded()?'replay':'play')+' '+label;
 }
 walk.classList.toggle('is-playing',running);
}
function showTokens(groups){
 // Keep existing nodes in place as the prefix grows. Rewinding removes just the suffix.
 const tokens=groups.slice(0,beat+1).flat();
 const existing=$$('.tok',walkStream);
 let keep=0;
 while(keep<tokens.length&&existing[keep]?.textContent===tokens[keep])keep++;
 while(walkStream.children.length>Math.max(0,keep*2-1))walkStream.lastElementChild.remove();
 for(const t of tokens.slice(keep)){
  if(walkStream.children.length)walkStream.insertAdjacentHTML('beforeend',ic('right'));
  const tag=document.createElement('span');tag.className='tok '+tokenClass(t);tag.textContent=t;
  walkStream.appendChild(tag);
 }
}
function showSubgoals(item){
 const before=beat<2, injected=before&&way===1;
 const list=before?(injected?episodeData.drawer.before:steps[way-1]?.list):item.list;
 $('#flow-tool').toggleAttribute('data-error',injected);
 txt('#flow-tool',!before?item.op:injected?'Injected plan':list?'Saved plan':'Working memory');
 $('#flow-empty').hidden=!!list;
 $('#flow-list').hidden=!list;
 if(list)$$('#flow-list li').forEach((li,k)=>{
   const state=list[k]==='in_progress'?'current':list[k];
   if(li.dataset.state!==state || !li.hasAttribute('aria-label')){
    li.dataset.state=state;
    li.setAttribute('aria-label',li.textContent+', '+(state==='current'?'in progress':state));
   }
 });
 txt('#flow-state',!before?item.captions[2]:injected?'Grasp marked complete.':list?'From the previous turn.':'The list starts empty.');
}
const drawerFrame=n=>media+'drawer-f'+n+'.webp';
function showOutput(item){
 const active=beat===3,plan=way===0,previousPlan=way===1&&!active,still=$('#flow-still'),cover=$('#flow-cover');
 cover.hidden=!plan&&!previousPlan;
 cover.toggleAttribute('data-empty',!active);
 txt('#flow-cover small',previousPlan?'Previous plan':active?'Plan saved':'Awaiting plan');
 const pending=!active&&!plan&&!previousPlan;
 still.hidden=!pending;
 if(pending&&still.getAttribute('src')!==drawerFrame(item.from))still.src=drawerFrame(item.from);
 $('#output-hold').hidden=!pending;
 walkClip.hidden=!active||plan;
 $('.clip-time',walk).hidden=walkClip.hidden;
 if(!plan&&beat>=2&&walkClip.preload!=='auto')walkClip.preload='auto';
 if(!plan&&walkClip.getAttribute('poster')!==drawerFrame(item.from))walkClip.poster=drawerFrame(item.from);
 txt('#flow-output',active?item.captions[3]:plan?'Waiting for the plan.':'Waiting for a trajectory.');
}
const motionSpan=()=> (steps[way].to-steps[way].from)/20;
function stillOutput(){
 if(walkClip.hidden)return;
 clipUnavailable=true;
 walkClip.pause();
 walkClip.hidden=true;
 const still=$('#flow-still');
 still.src=drawerFrame(steps[way].to);
 still.hidden=false;
 $('.clip-time',walk).hidden=true;
}
function syncWalkClip(){
 if(walkClip.hidden){walkClip.pause();return}
 if(walkClip.error||clipUnavailable){stillOutput();return}
 if(walkClip.readyState<1)return;
 const {from,to}=steps[way];
 const time=Math.min(to/20,from/20+walkTime);
 // Seek at a cut or a manual jump only. Native playback drives the motion clock.
 if(Math.abs(walkClip.currentTime-time)>.028)walkClip.currentTime=time;
 if(!walkPlayable()||walkTime>=motionSpan()){walkClip.pause();return}
 walkClip.playbackRate=walkSpeed;
 if(walkClip.paused){
  const position=walkIndex();
  walkClip.play().catch(error=>{
   if(error.name!=='AbortError'&&position===walkIndex()&&walkPlayable())stillOutput();
  });
 }
}
walkClip.addEventListener('loadedmetadata',syncWalkClip);
walkClip.addEventListener('error',stillOutput);
function walkPart(){
 const fraction=Math.min(1,walkTime/walkDuration());
 ways[way].style.setProperty('--filled',(beat+.12+.88*fraction)/flowNodes.length);
 flowNodes[beat].style.setProperty('--filled',.12+.88*fraction);
 if(!walkClip.hidden){
  const {from,to}=steps[way];
  $('.clip-time i',walk).style.setProperty('--played',Math.min(1,walkTime*20/(to-from)));
 }
}
function renderWalk(position,elapsed=0){
 selectedMotion=false;
 way=Math.floor(position/flowNodes.length);
 beat=position%flowNodes.length;
 walkTime=elapsed;
 const item=steps[way];
 walk.dataset.waypoint=way;
 walk.dataset.beat=beat;
 $('.flow',walk).dataset.flow=beat;
 if(fx.getAttribute('src')!==drawerFrame(item.from))fx.src=drawerFrame(item.from);
 fx.alt=item.captions[0];
 txt('#flow-input',item.captions[0]);
 walk.dataset.routeName=beat>0?item.decision:'None';
 txt('#flow-choice',beat>0?item.groups[1][0]:'');
 txt('#flow-note',beat>0?item.captions[1]:'Choose how to respond.');
 showSubgoals(item);
 showOutput(item);
 showTokens(item.groups);
 txt('#walk-title',item.notes[beat][0]);
 txt('#walk-detail',item.notes[beat][1]);
 txt('#walk-index','Stage '+(way+1)+'/'+steps.length+' · '+(beat+1)+'/'+flowNodes.length);
 txt('#stage-counter','Stage '+(way+1)+' of '+steps.length+' · '+stageNames[way]);
 const loopBox=$('#next-stage-loop');
 if(loopBox){
  const isLast=way===steps.length-1;
  loopBox.dataset.active=String(!isLast&&beat===3);
  loopBox.dataset.done=String(isLast&&beat===3);
  txt('#loop-pill',isLast?'All 5 stages complete · Replay ↺':'Next stage → 0'+(way+2)+' '+stageNames[way+1]);
 }
 ways.forEach((button,k)=>{
   button.setAttribute('aria-pressed',String(k===way));
   button.dataset.position=k<way?'past':k===way?'current':'future';
   if(k!==way)button.style.setProperty('--filled',k<way?1:0);
 });
 flowNodes.forEach((node,k)=>{
   node.dataset.progress=k<beat?'done':k===beat?'active':'next';
   walkBeats[k].setAttribute('aria-pressed',String(k===beat));
   if(k!==beat)node.style.setProperty('--filled',k<beat?1:0);
 });
 $('#walk-prev').disabled=position===0;
 $('#walk-next').disabled=position===walkEnd;
 walkIcon();walkPart();syncWalkClip();
}
function drawWalk(time){
 if(!walkPlayable()){walkTick=0;walkClip.pause();return}
 if(!walkClip.hidden&&walkTime<motionSpan()){
  if(!walkClip.seeking&&walkClip.readyState>=2){
   walkTime=Math.max(0,walkClip.currentTime-steps[way].from/20);
   if(walkTime>=motionSpan()-.008||walkClip.ended){
    walkTime=motionSpan();
    walkClip.pause();
    walkClip.currentTime=steps[way].to/20;
   }
  }
 }else if(walkTick)walkTime+=Math.min(.16,(time-walkTick)/1000)*walkSpeed;
 walkTick=time;
 if(walkTime>=walkDuration()){
   if(walkIndex()<walkEnd)renderWalk(walkIndex()+1,walkTime-walkDuration());
   else{
     walkTime=walkDuration();
     walkIcon();walkPart();
     clearTimeout(walkLoopTimer);
     walkLoopTimer=setTimeout(()=>{if(walkPlayable())renderWalk(0,0);resumeWalk()},2400);
     return;
   }
 }else walkPart();
 walkRAF=requestAnimationFrame(drawWalk);
}
function resumeWalk(){
 clearTimeout(walkLoopTimer);
 cancelAnimationFrame(walkRAF);walkTick=0;
 syncWalkClip();
 if(walkPlayable())walkRAF=requestAnimationFrame(drawWalk);
}
function jumpWalk(position){
 if(position<0||position>walkEnd)return;
 clearTimeout(walkLoopTimer);
 running=false;
 // Manual navigation shows a motion's last frame. Play starts the selected motion.
 const item=steps[Math.floor(position/flowNodes.length)];
 const elapsed=position%flowNodes.length===3?(item.to-item.from)/20:0;
 renderWalk(position,elapsed);selectedMotion=elapsed>0;resumeWalk();
}
ways.forEach((b,i)=>b.onclick=()=>jumpWalk(i*flowNodes.length));
walkBeats.forEach((b,i)=>b.onclick=()=>jumpWalk(way*flowNodes.length+i));
$('#walk-prev').onclick=()=>jumpWalk(walkIndex()-1);
$('#walk-next').onclick=()=>jumpWalk(walkIndex()+1);
$('#loop-pill').onclick=()=>jumpWalk(way<steps.length-1?(way+1)*flowNodes.length:0);
walk.addEventListener('keydown',event=>{
 if(event.altKey||event.metaKey||event.ctrlKey||!['ArrowLeft','ArrowRight'].includes(event.key))return;
 event.preventDefault();
 jumpWalk(walkIndex()+(event.key==='ArrowRight'?1:-1));
});
$('#walk-speed').onclick=event=>{
 walkSpeed=walkSpeed===1 ? .5 : walkSpeed===.5 ? 1.5 : 1;
 walkClip.playbackRate=walkSpeed;
 event.currentTarget.textContent=walkSpeed+'×';
 event.currentTarget.setAttribute('aria-label','Playback speed, '+walkSpeed+'×');
};
tog.onclick=()=>{
 if(walkEnded()){running=true;renderWalk(0)}
 else{
  running=!running;
  if(running&&selectedMotion){walkTime=0;selectedMotion=false}
  walkIcon();walkPart();
 }
 resumeWalk();
};
new IntersectionObserver(([e])=>{
 const needed=Math.min(e.boundingClientRect.height*.55,innerHeight*.58);
 const visibleNow=e.isIntersecting&&e.intersectionRect.height>=needed;
 if(visibleNow!==walkVisible){walkVisible=visibleNow;resumeWalk()}
},{threshold:Array.from({length:21},(_,i)=>i/20)}).observe(walk);
document.addEventListener('refresh-media',resumeWalk);
motion.addEventListener('change',()=>{if(motion.matches){running=false;walkIcon();resumeWalk()}});
renderWalk(0);
const patchUI=choose('patch',key=>{
 $$('#repair-list>div').forEach((el,i)=>{
   const state=episodeData.drawer[key][i];
   el.dataset.state=state;$('em',el).textContent=state.replace('_',' ');
 });
 $('.repair-code').dataset.view=key;
});
patchUI('after');

choose('route',mode=>{
 $$('[data-seq]').forEach(el=>el.hidden=el.dataset.seq!==mode);updateNav();
});
function demonstrateRouting(){
 const p=+$('#prob').value,word=p/10,skip=100-p;
 const decide=(a,b)=>a>b?'Think':a===b?'Tie':'Skip';
 txt('#prob-value',p+'%');
 txt('#empty-pick',decide(word,skip));
 txt('#greedy-pick',p<50?'Act':decide(p,skip));
 txt('#empty-why','Each word has '+Number(word.toFixed(1))+'%. Closing has '+skip+'%.');
 txt('#greedy-why','Think has '+p+'%. Act has '+skip+'%.');
 for(const [id,n] of [['#empty-mix',10],['#greedy-mix',1]]){
  const segs=Array(n).fill('<i style="flex:'+p/n+'"></i>').join('');
  $(id).innerHTML=segs+'<i style="flex:'+skip+'"></i>';
 }
}
$('#prob').oninput=demonstrateRouting;demonstrateRouting();
const controls=$$('.curve-control input'),presets={lift:[.2,.46,-.12,-.08],settle:[.34,.36,-.16,.05],bend:[.16,.08,-.39,-.12]};
function redraw(){
 const cs=controls.map(c=>Number(c.value));
 cs.forEach((v,i)=>txt('#out'+i,(v>=0?'+':'−')+Math.abs(v).toFixed(2)));
 const E=t=>cs[0]/Math.sqrt(2)+cs[1]*Math.sqrt(1.5)*t+cs[2]*Math.sqrt(2.5)*(3*t*t-1)/2+cs[3]*Math.sqrt(3.5)*(5*t*t*t-3*t)/2;
 const all=Array.from({length:241},(_,i)=>E(i/120-1));
 const scale=Math.max(1,Math.ceil(Math.max(...all.map(Math.abs))*2)/2);
 const X=t=>49+426*t,Y=v=>116-96*v/scale;
 let grid='';
 for(let i=-2;i<=2;i++){
    const v=i*scale*.5,y=Y(v);
    grid+='<path d="M49 '+y+'H475" stroke="'+(i?'#dde1e4':'#aab5b9')+'" stroke-dasharray="'+(i?'3 4':'0')+'"/><text x="36" y="'+(y+5)+'" text-anchor="end">'+Number(v.toFixed(2))+'</text>';
 }
 for(let i=0;i<=4;i++)grid+='<text x="'+X(i/4)+'" y="243" text-anchor="middle">'+i*100+(i===4?' ms':'')+'</text>';
 $('#curve-grid').innerHTML=grid;
 const d=all.map((v,i)=>(i===0?'M':'L')+X(i/240).toFixed(1)+' '+Y(v).toFixed(2)).join(' ');
 $('#main-line').setAttribute('d',d);
 $('#fill-line').setAttribute('d',d+' L475 212H49Z');
 const sample=Array.from({length:8},(_,i)=>E(i/4-1));
 $('#curve-samples').innerHTML=sample.map((v,i)=>'<circle cx="'+X(i/8)+'" cy="'+Y(v)+'" r="5.6"><title>'+50*i+' ms, '+v.toFixed(3)+'</title></circle>').join('');
 $('#sample-values').innerHTML=sample.map(v=>'<b>'+v.toFixed(2)+'</b>').join('');
}
const setPreset=choose('shape',shape=>{
 controls.forEach((ctrl,i)=>ctrl.value=presets[shape][i]);redraw();
});
controls.forEach(ctrl=>ctrl.oninput=()=>{
 $$('[data-shape]').forEach(b=>b.setAttribute('aria-pressed','false'));redraw();
});
$('#reset-coeffs').onclick=()=>setPreset('lift');redraw();
const phaseData=[
 ['Empty list','Create subgoals','Reach for the bowl','At the start, pair the original motion with a turn that creates an ordered list of subgoals.'],
 ['Grasp in progress','<|box_start|>','Keep approaching','During a smooth approach the first output is the action marker. There is no text target before it.'],
 ['Grasp in progress','Update subgoals','Carry to drawer','As the bowl lifts, mark the grasp complete and activate placement. Keep the recorded motion for the next 0.40 seconds.'],
 ['Placement in progress','Update subgoals','Reach for handle','After release, mark placement complete and make closing the drawer the next subgoal.'],
 ['Closure in progress','<|box_start|>','Push drawer shut','Inside the final movement, supervise another direct chunk from the recorded trajectory.']
];
choose('phase',key=>{
 phaseData[+key].forEach((msg,i)=>txt('#phase-'+['from','op','to','why'][i],msg));
});
const recipeData=JSON.parse($('#samples').textContent);
let conf='confirm',tempId='tool24';
function showExample(key){
 const q=recipeData[key],tool=Boolean(q.temperature),group=tool?'tool':key==='question'?'question':'confirm';
 for(const g of ['confirm','question','tool'])$('#condition-'+g).hidden=g!==group;
 txt('#sample-source',q.source);txt('#sample-input',q.instruction);
 txt('#sample-reply',q.visible);$('#sample-reason').hidden=!q.brief;
 $('#sample-call').hidden=!tool;$('#sample-receipt').hidden=!tool;
 txt('#sample-temp',tool?'temperature = '+q.temperature+'°C':'');
 txt('#sample-target',tool?'25 original action targets · '+(q.temperature===24?'stove':'plate')+' demonstration':'25 original action targets · single arm');
 txt('#recipe-caption',tool?'The synthetic reading selects a destination-matched demonstration.':group==='confirm'?'Keep the same visible confirmation, with or without a short reasoning prefix.':'The first verb is read directly from the task description.');
}
choose('recipe',g=>showExample(g==='tool'?tempId:g==='confirm'?conf:g));
choose('branch',value=>{tempId=value;showExample(value)});
choose('confirmation',value=>{conf=value;showExample(value)});
showExample(tempId);
choose('suite',key=>{
 for(const row of $$('#deadline-rows>[data-method]')){
  const [a,b,d]=row.dataset[key].split(',');
  $$('.compare-bars>div',row).forEach((el,i)=>{
    const score=(i?b:a)+'%';
    $('i',el).style.width=score;$('span',el).textContent=score;
  });
  $('.median span',row).textContent=d+' s';
 }
 const counter=key==='temperature';
 txt('#suite-n',counter?'20 episodes':'42 episodes');
 txt('#suite-explain',counter?'Unified-RUA completes 17 of 20 sensor trials under both protocols. PEAR-27B completes 16 without a limit and none within 15 seconds.':'Unified-RUA completes 38 of 42 trials without a time limit and 36 of 42 within 15 seconds. Fast-RUA-27B completes all 42 without a limit and none within 15 seconds.');
});

// Keep the active control call separate from the most recent reasoning turn.
const twoDigits=n=>String(n).padStart(2,'0');
const tracePanel=$('#live-call'),jumpStrip=$('#think-stops'),turnCards=$('#trace-cards');
const actionDots=$('#command-strip'),thinkLine=$('#think-line');
let traceKey='',lastDot=-1;
function recordedCall(tool){
 return tool.name+'('+JSON.stringify(tool.arguments)+')';
}
function toolText(d,decision,received=true){
 const tool=decision.tool;
 if(tool.name==='query_sensor')return 'query_sensor("stove")'+(received?' → '+d.temp+'°C':'');
 if(decision.source==='Example'){
  if(tool.name==='todo_write')return 'Create subgoals · '+tool.steps.join(' → ');
  if(tool.name==='todo_patch'){
   if(tool.arguments.reopen?.length)return 'Reopen subgoal · '+decision.label;
   if(tool.arguments.in_progress==='3')return 'Update subgoals · Placement complete → Close drawer';
   return 'Update subgoals · Grasp complete → '+(d.destination?'Place on '+d.destination:'Place bowl');
  }
 }
 return recordedCall(tool);
}
function originLabel(item){
 if(item.source==='Recorded')return 'Recorded log';
 if(item.tool&&item.tool.name==='query_sensor')return 'Recorded sensor call';
 return 'Subgoal transition';
}
function jumpToCall(n,show=false){
 video.pause();
 goToTime(track[Math.min(track.length,Math.max(1,n))-1][0]);
 if(show){
   const dest=jumpStrip.querySelector('[data-inspect="'+n+'"]');
   dest?.focus({preventScroll:true});
   clockBox.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});
 }
}
function buildDecisions(rec){
 traceKey='';lastDot=-1;
 jumpStrip.replaceChildren();turnCards.replaceChildren();
 for(const item of rec.decisions){
   const number=twoDigits(item.at),eventTime=track[item.at-1][0];
   const button=document.createElement('button');
   button.type='button';button.dataset.inspect=item.at;
   button.title='Pause at '+asSeconds(eventTime);
   button.setAttribute('aria-label','Call '+number+' '+item.label+' at '+asSeconds(eventTime));
   button.innerHTML='<span>'+number+'</span> <b>'+escape(item.label)+'</b>';
   button.onclick=()=>jumpToCall(item.at);jumpStrip.append(button);
   const row=document.createElement('div');
   row.className='trace-row';
   const lines=[];
   function line(text,kind=''){lines.push('<code class="'+kind+'">'+escape(text)+'</code>')}
   if(item.source==='Recorded'){
     line('<think>'+item.thought+'</think>','thought');
   }
   line(toolText(rec,item),'tool');
   if(item.after){
     line('“'+rec.reply+'”','reply');
   }
   const origin=originLabel(item);
   row.innerHTML='<button type="button" title="Jump to this call"><span>'+ic('right')+'Call '+number+'</span><small>'+asSeconds(eventTime)+'</small></button>'+
     '<div><div class="trace-title"><b>'+escape(item.label)+'</b><small>'+escape(origin)+'</small></div>'+lines.join('')+'</div>';
   $('button',row).onclick=()=>jumpToCall(item.at,true);
   turnCards.append(row);
 }
}
function renderDecision(rec,idx,t,step,waiting){
 const n=idx+1,[begin,act,end,first,count]=track[idx];
 const sensor=rec.query!=null&&idx===0;
 const received=sensor&&(!timed||t>=rec.query);
 const state=recording+'/'+timed+'/'+idx+'/'+received+'/'+(received&&waiting);
 if(traceKey!==state){
   traceKey=state;
   const prev=rec.decisions.filter(s=>s.at<=n).at(-1);
   const thinking=prev.at===n;
   const label=thinking?'Think':'Fast';
   clockBox.dataset.mode=label;
   txt('#clock-route',label+' mode');
   txt('#event-title',(thinking?'Think':'Previous stage')+' · Call '+twoDigits(prev.at));
   txt('#trace-origin',originLabel(prev));
   const isRecordedThought=prev.source==='Recorded';
   if(thinkLine){
     const tags=$$('.think-tag',thinkLine);
     tags.forEach(tg=>tg.hidden=!isRecordedThought);
   }
   const note=isRecordedThought?prev.thought:(prev.after&&received?'Sensor reading received ('+rec.temp+'°C) → choose '+rec.destination:prev.thought);
   txt('#think-body',note);
   let caption=rec.moves[idx];
   if(received)caption=waiting?'The sensor reads '+rec.temp+'°C. Compare it with 60°C.':'“'+rec.reply+'”';
   txt('#episode-reply',caption);
   tracePanel.dataset.source=prev.source;
   tracePanel.dataset.current=String(thinking);
   if(thinking){
      txt('#event-result',toolText(rec,prev,received));
   }else{
      txt('#event-result','<|box_start|> → 25 queries · Direct trajectory');
   }
   for(const b of jumpStrip.children){
     b.setAttribute('aria-pressed',String(+b.dataset.inspect===prev.at));
   }
   txt('#motion-boundary','Steps '+(first+1)+'–'+(first+count));
   txt('#per-call-time',timed?Math.round((act-begin)*1000).toLocaleString('en-US')+' ms wait':count*50+' ms motion');
   actionDots.innerHTML='<i></i>'.repeat(count);lastDot=-1;
 }
 const completed=step-first;
 if(completed!==lastDot){
   lastDot=completed;
   [...actionDots.children].forEach((dot,j)=>dot.classList.toggle('sent',j<completed));
 }
}
function fromCallHash(){
 const parsed=/^#sensor-(cool|hot|drawer)-(\d{1,2})$/.exec(location.hash);
 if(!parsed)return;
 const key=parsed[1],n=Number(parsed[2]);
 if(n<1||n>episodeData[key].turns.length)return;
 chooseClock('clock');chooseEpisode(key);jumpToCall(n);
 requestAnimationFrame(()=>clockBox.scrollIntoView({block:'start',behavior:'instant'}));
}

const video=$('#clock-video'),seek=$('#clock-seek'),toggle=$('#clock-play'),clockBox=$('#episode-lab');
let recording='cool',timed=true,track=[],total=0,clockReq=0,currentCall=0;
const asSeconds=v=>Number(v).toFixed(2)+' s';
function trackAt(t){
 let j=track.findIndex(r=>t<r[2]-1e-6);
 return j<0?track.length-1:j;
}
function redrawClock(time=video.currentTime){
 const t=video.ended&&time===video.currentTime?total:Math.max(0,Math.min(time,total));
 const i=trackAt(t),row=track[i];
 currentCall=i;
 const [begin,act,end,f0,steps]=row;
 const step=f0+Math.min(steps,Math.max(0,Math.floor((t-act)*20+1e-5)));
 const waiting=t<act-1e-6;
 const rec=episodeData[recording];
 seek.value=t;
 seek.setAttribute('aria-valuetext',asSeconds(t)+' of '+asSeconds(total));
 $('.clock-strip').style.setProperty('--pos',t/total*100+'%');
 txt('#chunk-number','Call '+String(i+1).padStart(2,'0')+' / '+track.length);
 txt('#step-count',step+' / '+rec.steps+' steps');
 txt('#episode-elapsed',t.toFixed(2));
 const label=video.ended||t>=total-.001?'Complete':t===0&&video.paused?'Ready':waiting?'Policy wait':'Moving';
 txt('#phase-flag',label);$('#phase-flag').dataset.wait=waiting&&label==='Policy wait'?'yes':'no';
 renderDecision(rec,i,t,step,waiting);
 const status=video.ended?'replay':video.paused?'play':'pause';
 if(toggle.dataset.status!==status){
   toggle.innerHTML=ic(status);toggle.setAttribute('aria-label',status[0].toUpperCase()+status.slice(1)+' episode');toggle.dataset.status=status;
   $('#clock-over span').innerHTML=ic(status);
 }
 clockBox.classList.toggle('running',!video.paused);
 $('#call-prev').disabled=i===0;$('#call-next').disabled=i===track.length-1;
}
function tickClock(){
 cancelAnimationFrame(clockReq);
 redrawClock();
 if(!video.paused&&!video.ended)clockReq=requestAnimationFrame(tickClock);
}
function loadTrack(key,withWait,offset=0,play=false){
 recording=key;timed=withWait;
 const rec=episodeData[key];
 video.pause();
 track=rec.turns.map(([a,b,c,f,n])=>timed?[a,b,c,f,n]:[f/20,f/20,(f+n)/20,f,n]);
 total=timed?rec.seconds:rec.steps/20;
 buildDecisions(rec);
 video.poster=media+key+'-f0.webp';
 const file=media+key+(timed?'-clock':'')+'.mp4';
 video.setAttribute('aria-label',key==='drawer'?'Recorded drawer correction':'Recorded '+rec.temp+' degree stove experiment');
 txt('#episode-total',' / '+asSeconds(total));
 txt('#clock-source',(key==='drawer'?'LIBERO-10':'MuJoCo')+' · 20 Hz');
 txt('#wait-time',timed?asSeconds(rec.wait):'Omitted');
 txt('#move-time',asSeconds(rec.steps/20));
 const pieces=[];
 for(const [a,b,c] of track){
   if(timed)pieces.push('<i style="width:'+100*(b-a)/total+'%"></i>');
   pieces.push('<b style="width:'+100*(c-b)/total+'%"></b>');
 }
 $('#chunk-bars').innerHTML=pieces.join('');
 $('#clock-scale').innerHTML=Array.from({length:5},(_,i)=>'<span>'+(i?(i*total/4).toFixed(1):'0')+' s</span>').join('');
 seek.max=total;
 video.onloadedmetadata=()=>{if(offset>0)video.currentTime=offset;redrawClock(offset)};
 if(video.getAttribute('src')!==file)video.src=file;
 else if(video.readyState>=1)video.currentTime=offset;
 if(offset>0)video.preload='auto';
 redrawClock(offset);
 if(play)safePlay(video);
}
function goToTime(t){
 if(video.readyState<1){
   video.onloadedmetadata=()=>{video.currentTime=t;redrawClock(t)};
   video.preload='auto';
 }else video.currentTime=t;
 redrawClock(t)
}
function toggleClock(){
 if(!video.paused){video.pause();return}
 if(video.ended||video.currentTime>=total-.005)video.currentTime=0;
 safePlay(video);
}
const chooseEpisode=choose('episode',(k,user)=>loadTrack(k,timed,0,user));
const chooseClock=choose('timebase',kind=>{
 const useWait=kind==='clock';
 if(useWait===timed)return;
 const i=trackAt(video.currentTime),offset=Math.max(0,Math.min(track[i][2]-track[i][1],video.currentTime-track[i][1]));
 const time=useWait?episodeData[recording].turns[i][1]+offset:track[i][3]/20+offset;
 loadTrack(recording,useWait,video.currentTime<.025?0:time,!video.paused);
});
$$('[data-clock-link]').forEach(link=>link.onclick=()=>{chooseClock('clock');chooseEpisode(link.dataset.clockLink)});
toggle.onclick=toggleClock;$('#clock-over').onclick=toggleClock;
$('#clock-replay').onclick=()=>{goToTime(0);safePlay(video)};
// Always navigate by call index. The slider rounds times to a hundredth of a second.
$('#call-prev').onclick=()=>jumpToCall(currentCall);
$('#call-next').onclick=()=>jumpToCall(currentCall+2);
let movingBeforeSeek=false;
seek.onpointerdown=()=>{movingBeforeSeek=!video.paused;video.pause()};
seek.oninput=()=>goToTime(Number(seek.value));
seek.onchange=()=>{if(movingBeforeSeek)safePlay(video);movingBeforeSeek=false};
seek.onpointercancel=()=>{movingBeforeSeek=false};
for(const evt of ['play','pause','ended','seeked','loadeddata'])video.addEventListener(evt,tickClock);
new IntersectionObserver(entries=>{if(entries[0].intersectionRatio<.08)video.pause()},{threshold:[0,.08]}).observe(clockBox);
document.addEventListener('refresh-media',()=>{if(modal.open||document.hidden)video.pause()});
loadTrack('cool',true);
addEventListener('hashchange',fromCallHash);
fromCallHash();

addEventListener('hashchange',deepLink);deepLink();
})();

