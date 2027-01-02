function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

export default async function handler(req,res){
  if(req.method!=="GET")return send(res,405,{error:"Use GET to load authentication settings."});
  const url=process.env.SUPABASE_URL||"";
  const anonKey=process.env.SUPABASE_ANON_KEY||"";
  const adminEmail=(process.env.PROMOHUB_ADMIN_EMAIL||"").trim().toLowerCase();
  let validUrl=false;
  try{validUrl=new URL(url).protocol==="https:"}catch{}
  if(!validUrl||!anonKey)return send(res,200,{configured:false,error:"Inloggning är inte konfigurerad ännu. Kontakta administratören."});
  send(res,200,{configured:true,url,anonKey,adminEmail});
}
