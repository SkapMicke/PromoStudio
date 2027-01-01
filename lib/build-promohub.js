import {cp, mkdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";
import {build} from "esbuild";

const root=dirname(fileURLToPath(import.meta.url));
const source=join(root,"..","promohub");
const output=join(root,"..","dist","promohub");

await mkdir(output,{recursive:true});
for(const file of ["index.html","app.js","studio-plus.js","creation-tools.js","gallery-snapshot.js","style.css"]){
  await cp(join(source,file),join(output,file));
}
for(const directory of ["assets","lib"]){
  await cp(join(source,directory),join(output,directory),{recursive:true,force:true});
}
await build({
  entryPoints:[join(source,"auth-client.mjs")],
  outfile:join(output,"auth-client.js"),
  bundle:true,
  format:"iife",
  target:"es2020",
  minify:true
});
