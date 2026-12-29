import {requireAuth,sync,info,err} from "../lib/server.js";
export default async function handler(req,res){if(req.method!=="GET")return res.status(405).end();if(!requireAuth(req,res,"CRON_SECRET"))return;try{if(!info().enabled)return res.json({skipped:true,reason:"Tillstånd eller källa saknas."});const r=await sync();res.json({count:r.count})}catch(e){err(res,e)}}
