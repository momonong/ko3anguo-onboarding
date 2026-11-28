import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../dist/ko3anguo/",import.meta.url));
const out=fileURLToPath(new URL("../artifacts/inspect/",import.meta.url));
let html=await readFile(join(root,"index.html"),"utf8");
const script=html.match(/<script type="module" src="([^"]+)"><\/script>/)[1];
const style=html.match(/<link rel="stylesheet" href="([^"]+)">/)[1];
let css=await readFile(join(root,style),"utf8"), js=await readFile(join(root,script),"utf8");
const font=css.match(/url\("\.\/([^"]+\.ttf)"\)/)[1];
const embed=async (path,mime)=>`data:${mime};base64,${(await readFile(join(root,path))).toString("base64")}`;
css=css.replace(`./${font}`,await embed(`assets/${font}`,"font/ttf"));
const favicon=await embed("assets/ko.svg","image/svg+xml");
html=html.replace(/<base href="[^"]+">/,"").replace('href="assets/ko.svg"',`href="${favicon}"`)
  .replace(/<link rel="preload"[^>]+>/,"").replace(/<link rel="stylesheet"[^>]+>/,()=>`<style>${css}</style>`);
for(const file of await readdir(join(root,"media"))) {
  const ref=`media/${file}`,uri=await embed(ref,"image/webp");
  html=html.replaceAll(`src="${ref}"`,`src="${uri}"`);
  js=js.replaceAll(`"file":"${ref}"`,`"file":"${uri}"`);
}
// Local-file documents can change their fragment in place in every supported browser.
js=js.replace('u.searchParams.set("lang",lang);','if(location.protocol!=="file:")u.searchParams.set("lang",lang);');
html=html.replace(/<script type="module" src="[^"]+"><\/script>/,()=>`<script type="module">${js.replace(/<\/script/gi,"<\\/script")}</script>`);
await mkdir(out,{recursive:true});
await writeFile(join(out,"guide.html"),html);
console.log("artifacts/inspect/guide.html");
