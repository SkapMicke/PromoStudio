import {createServer} from "node:http";
import {createReadStream,existsSync} from "node:fs";
import {spawn} from "node:child_process";
import {stat} from "node:fs/promises";
import {extname,join,resolve,sep} from "node:path";
import os from "node:os";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import authConfig from "../api/promohub/auth-config.js";
import customers from "../api/promohub/customers.js";
import inviteUser from "../api/promohub/invite.js";
import customerRequest from "../api/customer-request.js";
import siteActivity from "../api/site-activity.js";

const root=fileURLToPath(new URL("../dist/",import.meta.url));
const projectRoot=fileURLToPath(new URL("../",import.meta.url));
const require=createRequire(import.meta.url);
const apiRoutes={
  "/api/customer-request":customerRequest,
  "/api/site-activity":siteActivity,
  "/api/promohub/image-generate":require("../promohub/api/image-generate.js"),
  "/api/promohub/simon-gallery":require("../promohub/api/simon-gallery.js"),
  "/api/promohub/simon-image":require("../promohub/api/simon-image.js"),
  "/api/promohub/auth-config":authConfig,
  "/api/promohub/invite":inviteUser,
  "/api/promohub/customers":customers
};
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webmanifest":"application/manifest+json; charset=utf-8",".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon"};

const server=createServer(async(req,res)=>{
  const api=apiRoutes[new URL(req.url,"http://localhost").pathname];
  if(api)return api(req,res);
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

const dataRoot=process.env.LOCALAPPDATA||join(os.homedir(),"AppData","Local");
const localAiRoot=join(dataRoot,"SDM-PromoStudio","image-ai");
const localAiPython=join(localAiRoot,"venv","Scripts","python.exe");
let localAiProcess=null;
if(existsSync(localAiPython)){
  localAiProcess=spawn(localAiPython,[join(projectRoot,"promohub","local-image-ai.py")],{
    cwd:projectRoot,
    env:{...process.env,SDM_AI_MODEL_DIR:join(localAiRoot,"models","sdxl-base-1.0")},
    windowsHide:true,
    stdio:"inherit"
  });
  localAiProcess.on("error",error=>console.error("Could not start local image AI:",error.message));
  localAiProcess.on("exit",code=>{if(code!==0&&code!==null)console.error("Local image AI stopped with exit code",code)});
}
function stopLocalAi(){if(localAiProcess&&!localAiProcess.killed)localAiProcess.kill()}
function shutdown(){stopLocalAi();server.close(()=>process.exit(0))}
process.on("SIGINT",shutdown);
process.on("SIGTERM",shutdown);
