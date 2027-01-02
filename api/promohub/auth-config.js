function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

function isSecretKey(key){
  if(key.startsWith("sb_secret_"))return true;
  try{
    const payload=JSON.parse(Buffer.from(key.split(".")[1],"base64url").toString("utf8"));
    return payload.role==="service_role";
  }catch{return false}
}

export default async function handler(req,res){
  if(req.method!=="GET")return send(res,405,{error:"Use GET to load authentication settings."});
  if(process.env.STUDIO_ACCOUNTS_ENABLED!=="true")return send(res,403,{error:"Inloggning är avstängd."});
  const url=process.env.SUPABASE_URL||"";
  const anonKey=process.env.SUPABASE_ANON_KEY||"";
  const adminEmail=(process.env.PROMOHUB_ADMIN_EMAIL||"").trim().toLowerCase();
  let validUrl=false;
  try{validUrl=new URL(url).protocol==="https:"}catch{}
  if(!validUrl||!anonKey||isSecretKey(anonKey))return send(res,200,{configured:false,error:"Inloggningen är inte korrekt konfigurerad. Kontrollera SUPABASE_URL och den publika SUPABASE_ANON_KEY i Vercel."});
  send(res,200,{configured:true,url,anonKey,adminEmail});
}
