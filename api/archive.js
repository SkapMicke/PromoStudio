import {requireAuth,archive,err} from "../lib/server.js";
export default async function handler(req,res){if(req.method!=="POST")return res.status(405).end();if(!requireAuth(req,res))return;try{res.json({files:await archive(req.body.prefix)})}catch(e){err(res,e)}}
