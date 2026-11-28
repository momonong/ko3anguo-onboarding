const chapterIds = ["worlds","class","family","romance","silver"];
const locales = ["zh-TW","vi","en"];
const languageLabels = {"zh-TW":"繁中",vi:"Tiếng Việt",en:"English"};
const fullLanguages = {"zh-TW":"繁體中文",vi:"Tiếng Việt",en:"English"};
const chapterMedia = {class:"gold-ensemble",family:"iron-ensemble",silver:"silver-ensemble"};
const emblems = ["金","鐵","銀"];
function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]));
}
function pageLink(lang, anchor) { return `?lang=${encodeURIComponent(lang)}#${encodeURIComponent(anchor)}`; }
function number(n) { return String(n).padStart(2,"0"); }
function chapterNumber(lang, n, ui) { return lang === "zh-TW" ? `第 ${number(n)} 章` : `${ui.chapter} ${number(n)}`; }
function icon(name) {
  const paths={down:"<path d=\"M4 8h12M10 2l6 6-6 6\"/>", up:"<path d=\"M3 13 14 2M5 2h9v9\"/>",back:"<path d=\"M15 8H3m6-6L3 8l6 6\"/>",menu:"<path d=\"M2 4h13M2 8h13M2 12h9\"/>",book:"<path d=\"M2 3h5l2 2 2-2h5v11h-5l-2 1-2-1H2zM9 5v10\"/>", source:"<path d=\"M9 3h6v6m0-6-8 8M7 5H3v10h10v-4\"/>"};
  return `<svg width="17" height="17" viewBox="0 0 18 17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter">${paths[name]}</svg>`;
}
function photoTag(meta, alt, cls="", priority=false) {
  return `<img class="${cls}" src="${esc(meta.file)}" width="${meta.width}" height="${meta.height}" alt="${esc(alt)}" ${priority?'fetchpriority="high"':'decoding="async"'}>`;
}
function credit(meta,ui) {
  const host = new URL(meta.sourcePage).hostname.replace(/^www\./,"");
  return `<a class="credit" href="${esc(meta.sourcePage)}" target="_blank" rel="noopener noreferrer">${esc(ui.source)} · ${esc(host)} ${icon("source")}</a>`;
}
function languageNav(lang,ui,anchor) {
  return `<nav class="languages" aria-label="${esc(ui.languages)}">${locales.map(l=>`<a href="${pageLink(l,anchor)}" data-lang="${l}" lang="${l}" hreflang="${l}" aria-label="${fullLanguages[l]}" ${l===lang?'aria-current="true"':''}>${languageLabels[l]}</a>`).join("")}</nav>`;
}
function toc(lang,ui,current) {
  const items=chapterIds.map((id,i)=>`<li><a data-chapter="${id}" href="${pageLink(lang,id)}" ${current===id?'aria-current="step"':''}><span class="nav-number">${number(i+1)}</span><span>${esc(ui.chapters[i])}</span><b aria-hidden="true">↗</b></a></li>`).join("");
  return `<ol class="toc-list">${items}</ol><a class="toc-atlas" data-jump="atlas" href="${pageLink(lang,"atlas")}">${icon("book")} ${esc(ui.atlas)}</a>`;
}
function worldPanel(ui,world) {
  return `<aside class="world-map" data-location="world-map"><div class="map-header"><h3>${esc(ui.worldsTitle)}</h3><p>${esc(ui.worldsIntro)}</p></div><div class="world-buttons">${ui.worlds.map((w,i)=>`<button type="button" class="world world-${i}" data-world="${i}" aria-pressed="${i===world}" aria-controls="world-info"><b aria-hidden="true">${emblems[i]}</b><span>${esc(w)}</span></button>`).join("")}</div><div id="world-info" aria-live="polite"><strong>${esc(ui.places[world])}</strong><p>${esc(ui.worldNotes[world])}</p></div></aside>`;
}
function castResult(data,lang,actorId) {
  const ui=data.interface[lang], li=locales.indexOf(lang), person=data.cast.find(a=>a.id===actorId);
  const cards=person.roles.map(([rid,w,...names])=>{
    const meta=data.media[rid], role=names[li], tag=`${ui.worlds[w]} · ${ui.series[w]}`;
    const hint=rid==="gold-wuxiong"?ui.wuxiongCaption:rid==="silver-liubei"?ui.liubeiCaption:"";
    const selector=rid==="silver-xiaoqiao"?" square-portrait":(rid==="gold-wuxiong"?" group-portrait":"");
    const art=meta.file?`<div class="portrait${selector}">${photoTag(meta,`${person.names[li]} · ${role} · ${ui.series[w]}`)}</div>`:`<div class="role-id world-${w}"><span aria-hidden="true">${emblems[w]}</span><small>${esc(ui.card)}</small></div>`;
    return `<figure class="role-card" data-role="${rid}">${art}<figcaption><span class="world-tag world-${w}">${esc(tag)}</span><h4>${esc(role)}</h4>${hint?`<p class="identity-hint">${esc(hint)}</p>`:""}${meta.file?credit(meta,ui):""}</figcaption></figure>`;
  }).join("");
  return `<div class="actor-line"><h3>${esc(person.names[li])}</h3><span>${esc(ui.actor)}</span></div><p class="actor-note">${esc(person.note[li])}</p><div class="role-grid">${cards}</div>`;
}
function renderGuide(data,lang,chapter,actorId,world) {
  const ui=data.interface[lang], li=locales.indexOf(lang), active=data.guides[lang].find(c=>c.id===chapter), ix=chapterIds.indexOf(chapter);
  const chapterNav=toc(lang,ui,chapter), art=data.media["silver-ensemble"], mediaId=chapterMedia[chapter];
  const group=mediaId && data.media[mediaId], groupIndex=chapter==="class"?0:chapter==="family"?1:2;
  const illustration=group?.file?`<figure class="chapter-figure" data-location="chapter-photo">${photoTag(group,ui.ensemble[groupIndex])}<figcaption><span>${esc(ui.ensemble[groupIndex])}</span>${credit(group,ui)}</figcaption></figure>`:"";
  const sources=new Map();
  for(const item of data.facts.filter(f=>f.chapters.includes(chapter)&&!f.id.startsWith("cast-"))) {
    for(const url of item.urls){
      const host=new URL(url).hostname.replace(/^www\./,"");
      if(!sources.has(host))sources.set(host,url);
    }
  }
  const paragraphs=active.sections.map((s,i)=>{
    const body=s.paragraphs.map(p=>`<p>${esc(p)}</p>`).join("");
    const ending=(chapter==="class" && s.id==="black-dragon") || (chapter==="family" && s.id==="end");
    const story=ending?`<details class="ending" data-location="${esc(s.id)}"><summary>${esc(ui.ending)}</summary><div class="story-section"><h3>${esc(s.title)}</h3>${body}</div></details>`:`<section class="story-section" data-location="${esc(s.id)}"><h3>${esc(s.title)}</h3>${body}</section>`;
    return story+(i===0&&chapter==="worlds"?worldPanel(ui,world):"")+(i===0?illustration:"");
  }).join("");
  const directNext=chapterIds[ix+1];
  return `<a class="skip" href="#reader">${esc(ui.skip)}</a>
  <div class="progress-rail"><progress id="progress" max="100" value="0" aria-label="${esc(ui.progress)}"></progress></div>
  <header class="masthead" id="top" data-location="top"><div class="wrap header-inner"><a class="brand" data-jump="top" href="${pageLink(lang,"top")}" aria-label="${esc(ui.footer)}"><b class="brand-mark" aria-hidden="true">K<span>O</span></b><span class="brand-word">K.O.3an Guo<small>${esc(ui.guide)}</small></span></a><div class="header-tools"><a class="header-atlas" data-jump="atlas" href="${pageLink(lang,"atlas")}">${esc(ui.atlas)} ${icon("up")}</a>${languageNav(lang,ui,chapter)}</div></div></header>
  <main>
    <div class="poster-wrap wrap"><section class="poster" data-location="hero" aria-labelledby="hero-title"><div class="poster-type"><span class="eyebrow hero-meta"><i></i> ${esc(ui.meta)}</span><h1 id="hero-title">${ui.heroTitle.map(w=>`<span>${esc(w)}</span>`).join(lang==="zh-TW"?"":" ")}</h1><p>${esc(ui.intro)}</p><a class="button primary" href="${pageLink(lang,"worlds")}" data-chapter="worlds">${esc(ui.start)} ${icon("down")}</a></div><figure class="hero-photo">${photoTag(art,ui.photo,"",true)}<figcaption><span class="photo-corner" aria-hidden="true"></span>${esc(ui.photo)}</figcaption></figure></section></div>
    <div class="wrap reading-layout" id="chapters">
      <aside class="sidebar"><h2>${icon("menu")}${esc(ui.contents)}</h2><nav aria-label="${esc(ui.menu)}">${chapterNav}</nav></aside>
      <details class="mobile-contents" id="mobile-contents"><summary>${icon("menu")}<strong>${esc(ui.contents)}</strong><span aria-hidden="true">⌄</span></summary><nav aria-label="${esc(ui.menu)}">${chapterNav}</nav></details>
      <article id="reader" data-current="${chapter}" data-location="reader" tabindex="-1"><div class="article-head"><span class="eyebrow chapter-count"><i></i>${esc(chapterNumber(lang,ix+1,ui))} / 05</span><h2>${esc(active.title)}</h2><p class="lead">${esc(active.lead)}</p></div>
      ${paragraphs}
      <details class="sources" data-location="sources"><summary>${esc(ui.sources)}</summary><ul>${Array.from(sources).map(([name,url])=>`<li><a href="${esc(url)}" target="_blank" rel="noreferrer noopener" aria-label="${esc(ui.sourceOpen)} · ${esc(name)}">${esc(name)} ${icon("source")}</a></li>`).join("")}</ul></details>
      <nav class="chapter-pager" aria-label="${esc(ui.guideNav)}">${ix>0?`<a class="previous" data-chapter="${chapterIds[ix-1]}" href="${pageLink(lang,chapterIds[ix-1])}">${icon("back")} ${esc(ui.prev)}</a>`:"<span></span>"}<a class="button primary" ${directNext?`data-chapter="${directNext}"`:'data-jump="atlas"'} href="${pageLink(lang,directNext||"atlas")}">${esc(directNext?ui.next:ui.atlas)} ${icon("down")}</a></nav>
      </article>
    </div>
    <section class="atlas" id="atlas" tabindex="-1" data-location="atlas"><div class="wrap atlas-wrap"><div class="atlas-heading"><div><span class="eyebrow"><i></i>${esc(ui.atlasKicker)}</span><h2>${esc(ui.atlasTitle)}</h2></div><p>${esc(ui.atlasLead)}</p></div><div class="cast-picker" role="group" aria-label="${esc(ui.choose)}">${data.cast.map(a=>`<button type="button" data-actor="${a.id}" aria-pressed="${actorId===a.id}" aria-controls="cast-result">${esc(a.names[li])}</button>`).join("")}</div><div id="cast-result" aria-live="polite">${castResult(data,lang,actorId)}</div></div></section>
  </main><footer><div class="wrap footer-inner"><span>${esc(ui.footer)}</span><a href="${pageLink(lang,"top")}" data-jump="top">${esc(ui.top)} ↑</a></div></footer>`;
}
export { castResult, chapterIds, locales, renderGuide, worldPanel };
