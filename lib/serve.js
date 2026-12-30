import {createServer} from "node:http";
import {createReadStream} from "node:fs";
import {stat} from "node:fs/promises";
import {extname,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";

const root=fileURLToPath(new URL("../dist/",import.meta.url));
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8",".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon"};

createServer(async(req,res)=>{
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405,{Allow:"GET, HEAD"}).end();return}
  let path;
  try{
    const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    path=resolve(root,"."+ (pathname==="/" ? "/index.html" : pathname));
  }catch{res.writeHead(400).end("Bad request");return}
  if(!path.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(403).end("Forbidden");return}
  try{
    const file=await stat(path);
    if(!file.isFile()){res.writeHead(404).end("Not found");return}
    res.writeHead(200,{"Content-Type":types[extname(path).toLowerCase()]||"application/octet-stream","Content-Length":file.size,"X-Content-Type-Options":"nosniff"});
    if(req.method==="HEAD")res.end();
    else createReadStream(path).on("error",error=>res.destroy(error)).pipe(res);
  }catch(error){
    if(error.code==="ENOENT"||error.code==="ENOTDIR")res.writeHead(404).end("Not found");
    else {console.error(error);res.writeHead(500).end("Server error")}
  }
}).listen(3000,"127.0.0.1",()=>console.log("Öppna http://localhost:3000"));
