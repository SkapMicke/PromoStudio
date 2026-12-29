import {requireAuth,sync,load,err} from "../lib/server.js";
export default async function handler(req,res){if(req.method!=="POST")return res.status(405).end();if(!requireAuth(req,res))return;try{const out=await sync();res.json({...out,revision:(await load()).updated_at})}catch(e){err(res,e)}}
