import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import authConfig from "../api/promohub/auth-config.js";
import inviteUser from "../api/promohub/invite.js";
import customers from "../api/promohub/customers.js";

const root=join(dirname(fileURLToPath(import.meta.url)),"..");
const customerId="00000000-0000-4000-8000-000000000002";
const adminId="00000000-0000-4000-8000-000000000001";

function response(){
  return {headers:{},setHeader(name,value){this.headers[name]=value},end(body){this.body=body},statusCode:200};
}

test("public configuration exposes a publishable key but refuses a secret",async()=>{
  const keys=["SUPABASE_URL","SUPABASE_ANON_KEY","SUPABASE_SERVICE_ROLE_KEY","PROMOHUB_ADMIN_EMAIL","STUDIO_ACCOUNTS_ENABLED"];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  Object.assign(process.env,{SUPABASE_URL:"https://studio.supabase.co",SUPABASE_ANON_KEY:"sb_publishable_fake",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_fake",PROMOHUB_ADMIN_EMAIL:"Admin@Example.com",STUDIO_ACCOUNTS_ENABLED:"true"});
  try{
    const res=response();
    await authConfig({method:"GET"},res);
    assert.deepEqual(JSON.parse(res.body),{configured:true,url:"https://studio.supabase.co",anonKey:"sb_publishable_fake",adminEmail:"admin@example.com"});
    assert.equal(res.headers["Cache-Control"],"no-store");
    process.env.SUPABASE_ANON_KEY="sb_secret_fake";
    const secret=response();
    await authConfig({method:"GET"},secret);
    assert.doesNotMatch(secret.body,/sb_secret_fake/);
    assert.equal(JSON.parse(secret.body).configured,false);
    delete process.env.STUDIO_ACCOUNTS_ENABLED;
    const disabled=response();
    await authConfig({method:"GET"},disabled);
    assert.equal(disabled.statusCode,403);
    assert.doesNotMatch(disabled.body,/sb_secret_fake/);
  }finally{for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value}
});

test("invitations are disabled without sending mail",async()=>{
  const res=response();
  await inviteUser({method:"POST"},res);
  assert.equal(res.statusCode,410);
});

test("customer operations require a verified admin and enforce account status",async()=>{
  const keys=["SUPABASE_URL","SUPABASE_ANON_KEY","SUPABASE_SERVICE_ROLE_KEY","PROMOHUB_ADMIN_EMAIL","STUDIO_ACCOUNTS_ENABLED"];
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  const originalFetch=global.fetch;
  Object.assign(process.env,{SUPABASE_URL:"https://studio.supabase.co",SUPABASE_ANON_KEY:"sb_publishable_fake",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_fake",PROMOHUB_ADMIN_EMAIL:"admin@example.com",STUDIO_ACCOUNTS_ENABLED:"true"});
  const rows=new Map();
  const passwords=new Map();
  let adminWrites=0;
  global.fetch=async(input,init={})=>{
    const url=new URL(String(input)),headers=new Headers(init.headers);
    assert.equal(url.origin,"https://studio.supabase.co");
    const method=init.method||"GET",body=init.body?JSON.parse(init.body):null;
    const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{"Content-Type":"application/json"}});
    if(url.pathname==="/auth/v1/user"){
      assert.equal(headers.get("apikey"),"sb_publishable_fake");
      const token=headers.get("authorization");
      if(token==="Bearer admin-token")return reply({id:adminId,email:"admin@example.com",email_confirmed_at:"2024-01-01T00:00:00Z"});
      if(token==="Bearer customer-token")return reply({id:customerId,email:"customer@example.com",email_confirmed_at:"2024-01-01T00:00:00Z"});
      return reply({message:"Invalid token"},401);
    }
    assert.equal(headers.get("apikey"),"sb_secret_fake");
    assert.equal(headers.get("authorization"),null);
    if(url.pathname==="/rest/v1/studio_admin"){adminWrites++;return reply(null,201)}
    if(url.pathname==="/auth/v1/admin/users"&&method==="POST"){
      passwords.set(customerId,body.password);
      return reply({id:customerId,email:body.email},200);
    }
    if(url.pathname===`/auth/v1/admin/users/${customerId}`){
      if(method==="GET")return reply({id:customerId,email:"customer@example.com"});
      if(method==="PUT"){passwords.set(customerId,body.password);return reply({id:customerId,email:"customer@example.com"})}
      if(method==="DELETE"){passwords.delete(customerId);rows.delete(customerId);return reply({})}
    }
    if(url.pathname==="/rest/v1/studio_customers"){
      const id=url.searchParams.get("user_id")?.replace(/^eq\./,"");
      if(method==="POST"){rows.set(body.user_id,{password_version:0,password_in_progress:false,created_at:"2024-01-01",...body});return reply(null,201)}
      if(method==="GET")return reply(id?(rows.has(id)?[rows.get(id)]:[]):[...rows.values()]);
      if(method==="PATCH"){
        const row=rows.get(id),version=url.searchParams.get("password_version")?.replace(/^eq\./,"");
        const busy=url.searchParams.get("password_in_progress")?.replace(/^eq\./,"");
        if(!row||(version!==undefined&&String(row.password_version)!==version)||(busy!==undefined&&String(row.password_in_progress)!==busy))return reply([]);
        Object.assign(row,body);
        return reply([{user_id:id}]);
      }
    }
    throw Error(`Unexpected request: ${method} ${url}`);
  };
  const call=async(token,method="GET",body,query="")=>{
    const res=response();
    await customers({method,url:"/api/promohub/customers"+query,headers:token?{authorization:"Bearer "+token}:{},body},res);
    return {status:res.statusCode,data:JSON.parse(res.body)};
  };
  const fields={band_name:"Band",company_name:"Företag",contact_details:"Kontakt",active:true,expires_at:null};
  try{
    delete process.env.STUDIO_ACCOUNTS_ENABLED;
    assert.equal((await call("admin-token","GET",undefined,"?view=status")).status,403);
    process.env.STUDIO_ACCOUNTS_ENABLED="true";
    assert.equal((await call(null)).status,401);
    assert.equal((await call("invalid")).status,401);
    assert.equal((await call("customer-token")).status,403);
    assert.equal(adminWrites,0);
    assert.equal((await call("admin-token","GET",undefined,"?view=status")).data.user.isAdmin,true);
    assert.equal((await call("customer-token","POST",{action:"create",email:"x@example.com",password:"temporary",...fields})).status,403);
    assert.equal((await call("admin-token","POST",{action:"create",email:"customer@example.com",password:"temporary",...fields})).status,201);
    assert.equal((await call("admin-token")).data.customers.length,1);
    assert.equal((await call("customer-token","GET",undefined,"?view=status")).data.user.mustChangePassword,true);
    rows.get(customerId).password_in_progress=true;
    assert.equal((await call("customer-token","POST",{action:"changePassword",password:"new-password"})).status,409);
    assert.equal((await call("admin-token","POST",{action:"resetPassword",user_id:customerId,password:"another-password"})).status,409);
    rows.get(customerId).password_in_progress=false;
    assert.equal((await call("customer-token","POST",{action:"changePassword",password:"new-password"})).status,200);
    assert.equal(passwords.get(customerId),"new-password");
    assert.equal((await call("customer-token","GET",undefined,"?view=status")).data.user.access,true);
    assert.equal((await call("admin-token","POST",{action:"update",user_id:customerId,...fields,active:false})).status,200);
    assert.equal((await call("customer-token","GET",undefined,"?view=status")).status,403);
    assert.equal((await call("customer-token","POST",{action:"changePassword",password:"new-password"})).status,403);
    assert.equal((await call("admin-token","POST",{action:"update",user_id:customerId,...fields,expires_at:"2020-01-01T00:00:00Z"})).status,200);
    assert.equal((await call("customer-token","GET",undefined,"?view=status")).status,403);
    assert.equal((await call("admin-token","POST",{action:"update",user_id:customerId,...fields,expires_at:"2099-01-01T00:00:00Z"})).status,200);
    assert.equal((await call("admin-token","POST",{action:"resetPassword",user_id:customerId,password:"another-password"})).status,200);
    assert.equal((await call("customer-token","GET",undefined,"?view=status")).data.user.mustChangePassword,true);
    assert.equal((await call("admin-token","POST",{action:"delete",user_id:customerId})).status,200);
    assert.equal((await call("customer-token","GET",undefined,"?view=status")).status,403);
  }finally{
    global.fetch=originalFetch;
    for(const [key,value] of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value;
  }
});

test("project policies require the owner and active, unexpired access",async()=>{
  const sql=await readFile(join(root,"supabase","promohub-customers-migration.sql"),"utf8");
  assert.match(sql,/as restrictive/i);
  assert.match(sql,/owner_id = \(select auth\.uid\(\)\)/i);
  assert.match(sql,/c\.active[\s\S]*c\.expires_at > now\(\)[\s\S]*not c\.must_change_password/i);
  assert.match(sql,/revoke all on public\.studio_customers, public\.studio_admin from public, anon, authenticated/i);
});
