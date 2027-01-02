import {createClient} from "@supabase/supabase-js";

function send(res,status,payload){
  res.statusCode=status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(payload));
}

function fail(status,message){return Object.assign(Error(message),{status})}
function check(error,message){if(error){console.error("Customer operation failed:",error.code||error.status||error.name);throw fail(502,message)}}

async function bodyOf(req){
  if(req.body&&typeof req.body==="object")return req.body;
  const chunks=[];let size=0;
  if(typeof req.body==="string"){
    if(Buffer.byteLength(req.body)>16384)throw fail(413,"Förfrågan är för stor.");
    try{return JSON.parse(req.body)}catch{throw fail(400,"Förfrågan innehåller ogiltig JSON.")}
  }
  for await(const chunk of req){
    size+=chunk.length;
    if(size>16384)throw fail(413,"Förfrågan är för stor.");
    chunks.push(chunk);
  }
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"))}catch{throw fail(400,"Förfrågan innehåller ogiltig JSON.")}
}

function emailOf(value){
  const email=typeof value==="string"?value.trim().toLowerCase():"";
  if(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw fail(400,"Ange en giltig e-postadress.");
  return email;
}

function passwordOf(value){
  if(typeof value!=="string"||value.length<8||value.length>128)throw fail(400,"Lösenordet måste innehålla mellan 8 och 128 tecken.");
  return value;
}

function customerFields(body){
  const fields={};
  for(const name of ["band_name","company_name","contact_details"]){
    if(typeof body[name]!=="string"||body[name].length>(name==="contact_details"?1000:200))throw fail(400,"Kontrollera bandnamn, företagsnamn och kontaktuppgifter.");
    fields[name]=body[name].trim();
  }
  if(typeof body.active!=="boolean")throw fail(400,"Ange om kontot ska vara aktivt.");
  fields.active=body.active;
  if(body.expires_at===null||body.expires_at==="")fields.expires_at=null;
  else {
    const date=new Date(body.expires_at);
    if(typeof body.expires_at!=="string"||!Number.isFinite(date.getTime()))throw fail(400,"Ange ett giltigt utgångsdatum.");
    fields.expires_at=date.toISOString();
  }
  return fields;
}

function customerId(value){
  if(typeof value!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))throw fail(400,"Ogiltigt kundkonto.");
  return value;
}

async function changeCustomerPassword(admin,id,version,password,firstChange){
  const claimed=await admin.from("studio_customers")
    .update({must_change_password:true,password_in_progress:true,password_version:version+1})
    .eq("user_id",id).eq("password_version",version).eq("password_in_progress",false)
    .select("user_id");
  check(claimed.error,"Lösenordsändringen kunde inte påbörjas.");
  if(!claimed.data?.length)throw fail(409,"En annan lösenordsändring pågår eller kontot ändrades. Försök igen.");
  const updated=await admin.auth.admin.updateUserById(id,{password});
  if(updated.error){
    if(updated.error.status>=400&&updated.error.status<500&&updated.error.status!==408&&updated.error.status!==429){
      const released=await admin.from("studio_customers").update({password_in_progress:false})
        .eq("user_id",id).eq("password_version",version+1).select("user_id");
      check(released.error,"Lösenordet kunde inte ändras och kontot behöver kontrolleras av administratören.");
      if(!released.data?.length)throw fail(409,"Kontot ändrades samtidigt. Kontakta administratören.");
      throw fail(400,"Lösenordet kunde inte ändras. Kontrollera Supabases lösenordskrav.");
    }
    console.error("Password update failed:",updated.error.code||updated.error.name);
    throw fail(502,"Lösenordsändringens resultat är osäkert. Kontakta administratören innan ett nytt försök.");
  }
  const finished=await admin.from("studio_customers")
    .update({password_in_progress:false,must_change_password:!firstChange})
    .eq("user_id",id).eq("password_version",version+1).eq("password_in_progress",true).select("user_id");
  check(finished.error,"Lösenordet ändrades, men kontot kunde inte uppdateras. Kontakta administratören.");
  if(!finished.data?.length)throw fail(409,"Kontot ändrades samtidigt. Kontakta administratören.");
}

export default async function handler(req,res){
  if(!["GET","POST"].includes(req.method))return send(res,405,{error:"Metoden stöds inte."});
  if(process.env.STUDIO_ACCOUNTS_ENABLED!=="true")return send(res,403,{error:"Inloggning är avstängd."});
  const url=process.env.SUPABASE_URL||"";
  const anon=process.env.SUPABASE_ANON_KEY||"";
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY||"";
  const adminEmail=(process.env.PROMOHUB_ADMIN_EMAIL||"").trim().toLowerCase();
  let base;
  try{base=new URL(url)}catch{return send(res,503,{error:"Supabase-konfigurationen saknas. Kontrollera miljövariablerna i Vercel."})}
  if(base.protocol!=="https:"||!anon||!secret||!adminEmail)return send(res,503,{error:"Supabase-konfigurationen saknas. Kontrollera miljövariablerna i Vercel."});
  const token=String(req.headers.authorization||"").match(/^Bearer\s+(\S+)$/i)?.[1];
  if(!token)return send(res,401,{error:"Logga in för att fortsätta."});

  const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
  const publicClient=createClient(base.origin,anon,options);
  const admin=createClient(base.origin,secret,{
    ...options,
    global:{fetch:(input,init)=>{
      const headers=new Headers(init?.headers||(input instanceof Request?input.headers:undefined));
      if(secret.startsWith("sb_secret_")&&headers.get("authorization")==="Bearer "+secret)headers.delete("authorization");
      return fetch(input,{...init,headers});
    }}
  });
  try{
    const verified=await publicClient.auth.getUser(token);
    if(verified.error||!verified.data.user)return send(res,401,{error:"Inloggningen har gått ut. Logga in igen."});
    const user=verified.data.user;
    const isAdmin=Boolean(user.email_confirmed_at&&user.email?.trim().toLowerCase()===adminEmail);
    if(isAdmin){
      const {error}=await admin.from("studio_admin").upsert({singleton:true,user_id:user.id});
      check(error,"Administratören kunde inte aktiveras. Kör kundmigreringen i Supabase.");
    }

    if(req.method==="GET"&&new URL(req.url,"http://localhost").searchParams.get("view")==="status"){
      if(isAdmin)return send(res,200,{user:{id:user.id,email:user.email,isAdmin:true,access:true,mustChangePassword:false}});
      const {data,error}=await admin.from("studio_customers").select("active,expires_at,must_change_password").eq("user_id",user.id).maybeSingle();
      check(error,"Kundkontot kunde inte kontrolleras. Kör kundmigreringen i Supabase.");
      if(!data||!data.active)return send(res,403,{error:"Kontot är inte aktiverat. Kontakta administratören."});
      if(data.expires_at&&Date.parse(data.expires_at)<=Date.now())return send(res,403,{error:"Kontots tillgång har gått ut. Kontakta administratören."});
      return send(res,200,{user:{id:user.id,email:user.email,isAdmin:false,access:!data.must_change_password,mustChangePassword:data.must_change_password}});
    }

    if(req.method==="POST"){
      const body=await bodyOf(req);
      if(body.action==="changePassword"){
        const password=passwordOf(body.password);
        const {data,error}=await admin.from("studio_customers").select("active,expires_at,must_change_password,password_version").eq("user_id",user.id).maybeSingle();
        check(error,"Kundkontot kunde inte kontrolleras.");
        if(!data||!data.active||data.expires_at&&Date.parse(data.expires_at)<=Date.now())throw fail(403,"Kontot är avaktiverat eller har gått ut.");
        if(!data.must_change_password)throw fail(400,"Kontot behöver inte byta tillfälligt lösenord.");
        await changeCustomerPassword(admin,user.id,data.password_version,password,true);
        return send(res,200,{changed:true});
      }
      if(!isAdmin)throw fail(403,"Endast administratören kan hantera kunder.");
      if(body.action==="create"){
        const email=emailOf(body.email),password=passwordOf(body.password),fields=customerFields(body);
        if(email===adminEmail)throw fail(400,"Administratörens e-postadress kan inte användas som kundkonto.");
        const created=await admin.auth.admin.createUser({email,password,email_confirm:true});
        if(created.error)throw fail(400,created.error.code==="email_exists"||created.error.code==="user_already_exists"?"E-postadressen används redan.":"Kundkontot kunde inte skapas. Kontrollera e-postadressen och Supabases lösenordskrav.");
        if(!created.data.user?.id)throw fail(502,"Kundkontot kunde inte skapas.");
        const id=created.data.user.id;
        const saved=await admin.from("studio_customers").insert({user_id:id,email,...fields,must_change_password:true});
        if(saved.error){
          const rollback=await admin.auth.admin.deleteUser(id);
          if(rollback.error)console.error("Customer cleanup failed:",rollback.error.code||rollback.error.name);
          throw fail(502,rollback.error?"Kundprofilen kunde inte sparas och kontot kunde inte tas bort automatiskt. Kontrollera Supabase Authentication.":"Kundprofilen kunde inte sparas. Kontrollera att kundmigreringen är körd.");
        }
        return send(res,201,{created:true});
      }
      const id=customerId(body.user_id);
      const existing=await admin.from("studio_customers").select("user_id,password_version").eq("user_id",id).maybeSingle();
      check(existing.error,"Kundkontot kunde inte läsas.");
      if(!existing.data)throw fail(404,"Kundkontot finns inte längre.");
      if(body.action==="update"){
        const updated=await admin.from("studio_customers").update(customerFields(body)).eq("user_id",id).select("user_id");
        check(updated.error,"Kundkontot kunde inte uppdateras.");
        if(!updated.data?.length)throw fail(404,"Kundkontot finns inte längre.");
        return send(res,200,{updated:true});
      }
      if(body.action==="resetPassword"){
        const password=passwordOf(body.password);
        await changeCustomerPassword(admin,id,existing.data.password_version,password,false);
        return send(res,200,{reset:true});
      }
      if(body.action==="delete"){
        const deleted=await admin.auth.admin.deleteUser(id);
        check(deleted.error,"Kundkontot kunde inte raderas.");
        return send(res,200,{deleted:true});
      }
      throw fail(400,"Okänd åtgärd.");
    }

    if(!isAdmin)throw fail(403,"Endast administratören kan hantera kunder.");
    const customers=[];
    for(let offset=0;;offset+=1000){
      const {data,error}=await admin.from("studio_customers").select("user_id,email,band_name,company_name,contact_details,active,expires_at,must_change_password,created_at").order("created_at",{ascending:false}).range(offset,offset+999);
      check(error,"Kundlistan kunde inte hämtas. Kontrollera att kundmigreringen är körd.");
      customers.push(...data);
      if(data.length<1000)break;
    }
    return send(res,200,{customers});
  }catch(error){
    if(!error.status)console.error("Customer service error:",error.name);
    return send(res,error.status||502,{error:error.status?error.message:"Kontotjänsten kunde inte nås. Försök igen."});
  }
}
