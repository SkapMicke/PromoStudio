import {requireAuth,upload,err} from "../lib/server.js";
export default async function handler(req,res){if(req.method!=="POST")return res.status(405).end();if(!requireAuth(req,res))return;try{res.json(await upload(req.body.data,req.body.path))}catch(e){err(res,e)}}
