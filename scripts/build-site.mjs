import { access, copyFile, mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chapterIds, locales, renderGuide } from "../web/view.mjs";

async function main() {
  const repo=fileURLToPath(new URL("../",import.meta.url));
  const web=join(repo,"web");
  const out=join(repo,"dist","ko3anguo");
  const read=path=>readFile(join(web,path),"utf8");
  const json=async name=>JSON.parse(await read(`content/${name}.json`));
  const [guides,ui,cast,facts,silver,prequels]=await Promise.all(["guides","interface","cast","facts","media-silver","media-prequels"].map(json));
  const media={...prequels,...silver};
  const roles=cast.flatMap(a=>a.roles.map(r=>r[0]));
  const expected=[...roles,"gold-ensemble","iron-ensemble","silver-ensemble"];
  if(new Set(expected).size!==expected.length || JSON.stringify(Object.keys(media).sort())!==JSON.stringify(expected.sort()))throw Error("Media inventory disagrees with the cast and chapter list");
  for(const lang of locales) {
    const chapters=guides[lang], reference=guides["zh-TW"];
    const shape=arr=>arr.map(c=>[c.id,c.sections.map(s=>[s.id,s.paragraphs.length])]);
    if(chapters.map(c=>c.id).join()!==chapterIds.join() || JSON.stringify(shape(chapters))!==JSON.stringify(shape(reference)))throw Error("Unaligned chapters in "+lang);
    if(Object.keys(ui[lang]).sort().join()!==Object.keys(ui["zh-TW"]).sort().join())throw Error("Missing UI copy in "+lang);
  }
  const publicMedia={};
  for(const [id,m] of Object.entries(media)){
    if(!["verified","unavailable"].includes(m.status)||!m.identityEvidence)throw Error("Undocumented image "+id);
    if(m.file){
      if(m.status!=="verified"||m.file!==`media/${id}.webp`||new URL(m.sourcePage).protocol!=="https:")throw Error("Unverified asset "+id);
      await access(join(web,m.file));
    } else if(m.status!=="unavailable")throw Error("Missing asset "+id);
    publicMedia[id]={file:m.file,width:m.width,height:m.height,sourcePage:m.publicSourcePage || m.sourcePage};
  }
  const data={guides,interface:ui,cast,facts:facts.map(({id,chapters,urls})=>({id,chapters,urls})),media:publicMedia};
  const base = "/ko3anguo/";
  const hash=buf=>createHash("sha256").update(buf).digest("hex").slice(0,12);
  const css=await read("site.css"), font=await readFile(join(web,"fonts/barlow-condensed-extrabold.ttf"));
  const fontFile=`barlow-${hash(font)}.ttf`, cssWithFont=css.replace("./barlow-condensed-extrabold.ttf","./"+fontFile);
  const styleFile=`guide-${hash(cssWithFont)}.css`;
  const view=(await read("view.mjs")).replace(/^export \{.*\};\s*$/m,"");
  const client=`const DATA=${JSON.stringify(data)};\n${view}\n${await read("client.js")}`;
  const jsFile=`guide-${hash(client)}.mjs`, release=hash(cssWithFont+client+fontFile);
  const lang="vi";
  const html=`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="application-name" content="Ko3anguo Onboarding"><meta name="guide-release" content="${release}">
<base href="${base}"><title>${ui[lang].footer}</title><meta name="description" content="${ui[lang].intro}">
<meta name="theme-color" content="#ffcf39"><link rel="icon" href="assets/ko.svg" type="image/svg+xml">
<link rel="preload" href="assets/${fontFile}" as="font" type="font/ttf" crossorigin><link rel="stylesheet" href="assets/${styleFile}">
</head><body><div id="guide">${renderGuide(data,lang,"worlds","jiro",0)}</div><script type="module" src="assets/${jsFile}"></script></body></html>\n`;
  await mkdir(join(out,"assets"),{recursive:true});
  await mkdir(join(out,"media"),{recursive:true});
  for(const m of Object.values(media))if(m.file)await copyFile(join(web,m.file),join(out,m.file));
  await Promise.all([writeFile(join(out,"assets",jsFile),client),writeFile(join(out,"assets",styleFile),cssWithFont),writeFile(join(out,"assets",fontFile),font),
    copyFile(join(web,"fonts/OFL.txt"),join(out,"assets/barlow-OFL.txt")),copyFile(join(web,"favicon.svg"),join(out,"assets/ko.svg"))]);
  await writeFile(join(out,"index.html.tmp"),html);
  await rename(join(out,"index.html.tmp"),join(out,"index.html"));
  const keep=new Set([jsFile,styleFile,fontFile,"barlow-OFL.txt","ko.svg"]);
  for(const f of await readdir(join(out,"assets")))if(!keep.has(f)&&/^(guide-[a-f0-9]{12}\.(css|mjs)|barlow-[a-f0-9]{12}\.ttf)$/.test(f))await unlink(join(out,"assets",f));
  for(const f of await readdir(join(out,"media")))if(/^[a-z]+-[a-z]+\.webp$/.test(f)&&!Object.values(media).some(m=>m.file==="media/"+f))await unlink(join(out,"media",f));
  console.log(`${base} release ${release} · ${Object.values(media).filter(m=>m.file).length} local stills · ${locales.length} languages`);
}
await main();
