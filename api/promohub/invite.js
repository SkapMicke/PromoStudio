function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

async function bodyOf(req){
  if(req.body&&typeof req.body==="object")return req.body;
  if(typeof req.body==="string")return JSON.parse(req.body);
  const chunks=[];let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>16_384)throw Object.assign(Error("Request too large."),{status:413});
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"))}
  catch{throw Object.assign(Error("Request must contain valid JSON."),{status:400})}
}

function accessToken(req){
  const match=String(req.headers.authorization||"").match(/^Bearer\s+(\S+)$/i);
  return match?.[1]||"";
}

async function responseJson(response){
  try{return await response.json()}catch{return null}
}

export default async function handler(req,res){
  if(req.method!=="POST")return send(res,405,{error:"Use POST to send an invitation."});
  const url=process.env.SUPABASE_URL||"";
  const anonKey=process.env.SUPABASE_ANON_KEY||"";
  const serviceKey=process.env.SUPABASE_SERVICE_ROLE_KEY||"";
  const siteUrl=process.env.PROMOHUB_SITE_URL||"";
  const adminEmail=(process.env.PROMOHUB_ADMIN_EMAIL||"").trim().toLowerCase();
  let supabase,site;
  try{
    supabase=new URL(url);
    site=new URL(siteUrl);
  }catch{return send(res,503,{error:"Supabase Auth eller PROMOHUB_SITE_URL är inte konfigurerat."})}
  if(supabase.protocol!=="https:"||!anonKey||!serviceKey||!adminEmail||!["https:","http:"].includes(site.protocol)||site.protocol==="http:"&&!["localhost","127.0.0.1"].includes(site.hostname)){
    return send(res,503,{error:"Supabase Auth, PROMOHUB_ADMIN_EMAIL eller PROMOHUB_SITE_URL är inte konfigurerat."});
  }

  const token=accessToken(req);
  if(!token)return send(res,401,{error:"Logga in som administratör för att skicka inbjudningar."});
  let body;
  try{body=await bodyOf(req)}catch(error){return send(res,error.status||400,{error:error.message})}
  const email=String(body.email||"").trim().toLowerCase();
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return send(res,400,{error:"Ange en giltig e-postadress."});

  let verifiedResponse;
  try{
    verifiedResponse=await fetch(new URL("/auth/v1/user",supabase.origin),{
      headers:{apikey:anonKey,Authorization:"Bearer "+token},
      signal:AbortSignal.timeout(15_000)
    });
  }catch(error){
    console.error("PromoStudio admin verification failed:",error.message);
    return send(res,502,{error:"Kunde inte verifiera administratörsinloggningen."});
  }
  if(!verifiedResponse.ok)return send(res,401,{error:"Administratörsinloggningen är ogiltig eller har gått ut."});
  const verifiedUser=await responseJson(verifiedResponse);
  if(!verifiedUser||typeof verifiedUser.email!=="string")return send(res,502,{error:"Kunde inte verifiera administratörsinloggningen."});
  if(verifiedUser.email.trim().toLowerCase()!==adminEmail)return send(res,403,{error:"Endast det konfigurerade administratörskontot får skicka inbjudningar."});

  const redirectTo=new URL("/promohub/index.html?invite=1",site.origin);
  let invitation;
  try{
    invitation=await fetch(new URL("/auth/v1/invite?redirect_to="+encodeURIComponent(redirectTo.href),supabase.origin),{
      method:"POST",
      headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},
      body:JSON.stringify({email}),
      signal:AbortSignal.timeout(15_000)
    });
  }catch(error){
    console.error("PromoHub invitation request failed:",error.message);
    return send(res,502,{error:"Kunde inte nå e-postinbjudningstjänsten."});
  }
  if(!invitation.ok){
    const result=await responseJson(invitation);
    return send(res,502,{error:result?.msg||result?.message||"Supabase kunde inte skicka inbjudan. Kontrollera Auth och e-postinställningarna."});
  }
  const invited=await responseJson(invitation);
  if(typeof invited?.id!=="string"||!invited.id)return send(res,502,{error:"Inbjudan skickades, men kontots betalåtkomst kunde inte aktiveras."});

  let entitlement;
  try{
    entitlement=await fetch(new URL("/auth/v1/admin/users/"+encodeURIComponent(invited.id),supabase.origin),{
      method:"PUT",
      headers:{apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"},
      body:JSON.stringify({app_metadata:{promo_studio_paid:true}}),
      signal:AbortSignal.timeout(15_000)
    });
  }catch(error){
    console.error("PromoStudio paid access activation failed:",error.message);
    return send(res,502,{error:"Inbjudan skickades, men betalåtkomsten kunde inte aktiveras. Kontakta administratören innan du delar inlogget."});
  }
  if(!entitlement.ok){
    const result=await responseJson(entitlement);
    console.error("PromoStudio paid access activation failed:",result?.msg||result?.message||entitlement.status);
    return send(res,502,{error:"Inbjudan skickades, men betalåtkomsten kunde inte aktiveras. Kontakta administratören innan du delar inlogget."});
  }
  send(res,200,{sent:true,paidAccess:true});
}
