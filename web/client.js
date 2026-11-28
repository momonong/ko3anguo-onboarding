const root = document.querySelector("#guide");
const anchor = () => decodeURIComponent(location.hash.slice(1));
const localeQuery = () => new URL(location.href).searchParams.get("lang");
function preferredLanguage() {
  const query = localeQuery();
  if(locales.includes(query)) return query;
  try { const saved=localStorage.getItem("ko3anguo.language"); if(locales.includes(saved)) return saved; } catch {}
  return "vi";
}
let lang=preferredLanguage(), current=chapterIds.includes(anchor())?anchor():"worlds", actor="jiro", world=0, lastHash=location.hash;
function remember() {
  try { localStorage.setItem("ko3anguo.language",lang); } catch {}
}
function draw() {
  document.documentElement.lang=lang;
  const ui=DATA.interface[lang];
  document.title=ui.footer;
  document.querySelector('meta[name="description"]').content=ui.intro;
  root.innerHTML=renderGuide(DATA,lang,current,actor,world);
}
function locationId() {
  const y=window.scrollY;
  if(!y) return {key:"top",top:0};
  const entries=Array.from(root.querySelectorAll("[data-location]"));
  const found=entries.filter(e=>e.getBoundingClientRect().top<=80).pop()||entries[0];
  return {key:found.dataset.location,top:found.getBoundingClientRect().top};
}
function locate(hash, focus=false) {
  const id=chapterIds.includes(hash)?"reader":hash;
  const el=document.getElementById(id);
  if(el) {
    if(focus && (id==="atlas"||id==="reader"))el.focus({preventScroll:true});
    el.scrollIntoView({behavior:"instant",block:"start"});
  }
  progress();
}
function setURL(hash,replace=false) {
  const u=new URL(location.href);
  u.searchParams.set("lang",lang);
  u.hash=hash;
  if(u.href!==location.href) history[replace?"replaceState":"pushState"](null,"",u);
  lastHash=u.hash;
}
function syncLanguageLinks(hash) {
  for(const link of root.querySelectorAll("[data-lang]")) link.href=pageLink(link.dataset.lang,hash||"top");
}
function progress() {
  const reader=document.getElementById("reader"), bar=document.getElementById("progress");
  if(!reader||!bar)return;
  const article=reader.getBoundingClientRect();
  const fraction=Math.max(0,Math.min(1,(window.innerHeight*.75-article.top)/Math.max(1,article.height)));
  let p=(chapterIds.indexOf(current)+fraction)*100/chapterIds.length;
  if(document.getElementById("atlas").getBoundingClientRect().top<window.innerHeight*.45)p=100;
  if(!window.scrollY&&!location.hash)p=0;
  bar.value=Math.round(p);
}
function restore() {
  const hash=anchor();
  if(chapterIds.includes(hash))current=hash;
  lang=preferredLanguage();
  draw();remember();syncLanguageLinks(hash);
  if(hash)locate(hash);
  else {window.scrollTo({top:0,behavior:"instant"});progress();}
  lastHash=location.hash;
}
root.addEventListener("click",e=>{
  const control=e.target.closest("a,button");
  if(!control||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
  if(control.dataset.lang){
    const position=locationId(), hash=anchor();
    e.preventDefault();
    lang=control.dataset.lang;
    remember();
    setURL(hash,true);
    const menuWasOpen=document.getElementById("mobile-contents").open;
    draw();syncLanguageLinks(hash);
    if(menuWasOpen)document.getElementById("mobile-contents").open=true;
    const equivalent=root.querySelector(`[data-location="${CSS.escape(position.key)}"]`);
    if(equivalent)window.scrollBy({top:equivalent.getBoundingClientRect().top-position.top,behavior:"instant"});
    root.querySelector(`[data-lang="${lang}"]`)?.focus({preventScroll:true});
    progress();return;
  }
  const go=control.dataset.chapter||control.dataset.jump;
  if(go){
    e.preventDefault();if(chapterIds.includes(go))current=go;
    setURL(go);draw();syncLanguageLinks(go);locate(go,true);return;
  }
  if(control.dataset.actor){
    actor=control.dataset.actor;
    for(const item of root.querySelectorAll("[data-actor]"))item.setAttribute("aria-pressed",String(item.dataset.actor===actor));
    document.getElementById("cast-result").innerHTML=castResult(DATA,lang,actor);
    return;
  }
  if(control.hasAttribute("data-world")){
    world=Number(control.dataset.world);
    const ui=DATA.interface[lang], panel=document.getElementById("world-info");
    for(const item of root.querySelectorAll("[data-world]"))item.setAttribute("aria-pressed",String(Number(item.dataset.world)===world));
    panel.querySelector("strong").textContent=ui.places[world];panel.querySelector("p").textContent=ui.worldNotes[world];
  }
});
window.addEventListener("popstate",restore);
window.addEventListener("hashchange",()=>{if(location.hash!==lastHash) restore();});
let scheduled=false;
window.addEventListener("scroll",()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;progress();});}},{passive:true});
window.addEventListener("resize",progress);
if("scrollRestoration" in history)history.scrollRestoration="manual";
draw();remember();syncLanguageLinks(anchor());
if(anchor())locate(anchor());else progress();
