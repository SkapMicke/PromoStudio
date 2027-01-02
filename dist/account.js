(()=>{
  const button=document.getElementById("studioAccountBtn");
  if(!button||!StudioConfig.accountsEnabled)return;
  button.hidden=false;
  const dialog=document.createElement("dialog");
  dialog.id="studioAccountDialog";
  dialog.innerHTML='<div class="dialogHead"><h2 id="studioAccountTitle">Konto</h2><button class="iconBtn" type="button" id="studioAccountClose" aria-label="Stäng">×</button></div><div id="studioAccountContent"></div>';
  document.body.append(dialog);
  const $=selector=>dialog.querySelector(selector);
  const escape=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  let user=null,customers=[];

  function setButton(){
    button.textContent=user?user.email:"Logga in";
    button.title=user?.isAdmin?"Administratörskonto":user?"Konto":"Logga in";
    button.setAttribute("aria-label",user?"Konto för "+user.email:"Logga in");
  }
  function status(message,error=false){
    const node=$("#studioAccountStatus");
    if(node){node.textContent=message;node.setAttribute("role",error?"alert":"status")}
  }
  function showLogin(error=""){
    $("#studioAccountTitle").textContent="Logga in";
    $("#studioAccountContent").innerHTML='<p class="accountIntro">Logga in med e-post och lösenord för vattenstämpelfria affischer och projektsynk.</p><form id="studioLoginForm"><div class="accountFields"><label>E-post<input id="studioLoginEmail" type="email" autocomplete="username" required></label><label>Lösenord<input id="studioLoginPassword" type="password" autocomplete="current-password" required></label></div><p class="accountStatus" id="studioAccountStatus" role="status"></p><div class="accountActions"><button class="gold" type="submit">Logga in</button></div></form>';
    status(error,Boolean(error));
    $("#studioLoginForm").onsubmit=async event=>{
      event.preventDefault();
      const submit=event.submitter;submit.disabled=true;status("Loggar in…");
      try{
        user=await StudioAuth.signIn($("#studioLoginEmail").value,$("#studioLoginPassword").value);
        setButton();
        if(user.mustChangePassword)showPasswordChange();else location.reload();
      }catch(loginError){status(loginError.message,true);submit.disabled=false}
    };
  }
  function showPasswordChange(){
    $("#studioAccountTitle").textContent="Välj ett nytt lösenord";
    $("#studioAccountContent").innerHTML='<p class="accountIntro">Du måste byta ditt tillfälliga lösenord innan kontot kan användas.</p><form id="studioPasswordForm"><div class="accountFields"><label>Nytt lösenord<input id="studioPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label><label>Bekräfta lösenord<input id="studioPasswordConfirm" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label></div><p class="accountStatus" id="studioAccountStatus" role="status"></p><div class="accountActions"><button type="button" id="studioLogout" class="outline">Logga ut</button><button type="submit" class="gold">Spara lösenord</button></div></form>';
    $("#studioLogout").onclick=logout;
    $("#studioPasswordForm").onsubmit=async event=>{
      event.preventDefault();
      const password=$("#studioPassword").value;
      if(password!==$("#studioPasswordConfirm").value)return status("Lösenorden stämmer inte överens.",true);
      const submit=event.submitter;submit.disabled=true;status("Sparar lösenord…");
      try{await StudioAuth.updatePassword(password);location.reload()}
      catch(error){status(error.message,true);submit.disabled=false}
    };
  }
  async function logout(){
    try{await StudioAuth.signOut();location.reload()}
    catch(error){status("Utloggningen misslyckades: "+error.message,true)}
  }
  function datetimeLocal(value){
    if(!value)return "";
    const date=new Date(value);
    if(!Number.isFinite(date.getTime()))return "";
    return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  }
  function renderCustomers(){
    const filter=$("#studioSearch").value.trim().toLocaleLowerCase("sv-SE");
    const visible=customers.filter(customer=>[customer.email,customer.band_name,customer.company_name,customer.contact_details].some(value=>String(value||"").toLocaleLowerCase("sv-SE").includes(filter)));
    $("#studioCustomerList").innerHTML=visible.length?visible.map(customer=>{
      const state=!customer.active?"Avaktiverad":customer.expires_at&&Date.parse(customer.expires_at)<=Date.now()?"Utgången":customer.must_change_password?"Lösenordsbyte krävs":"Aktiv";
      return '<button type="button" class="studioCustomerRow" data-customer="'+escape(customer.user_id)+'"><strong>'+escape(customer.email)+'</strong><span>'+escape([customer.band_name,customer.company_name,state].filter(Boolean).join(" · "))+'</span></button>';
    }).join(""):'<p>Inga kunder matchar sökningen.</p>';
    $("#studioCustomerList").querySelectorAll("[data-customer]").forEach(row=>row.onclick=()=>showCustomerForm(customers.find(customer=>customer.user_id===row.dataset.customer)));
  }
  async function loadCustomers(){
    status("Hämtar kunder…");
    try{customers=await StudioAuth.listCustomers();renderCustomers();status("")}
    catch(error){status(error.message,true)}
  }
  function showAccount(){
    $("#studioAccountTitle").textContent=user.isAdmin?"Administratör":"Ditt konto";
    $("#studioAccountContent").innerHTML='<p class="accountIntro">Inloggad som <strong class="accountIdentity"></strong>. '+(user.access?"Vattenstämpeln är borttagen.":"Kontot saknar tillgång.")+'</p>'+(user.isAdmin?'<section class="accountInvite"><div class="studioCustomerHeading"><h3>Kunder</h3><button type="button" class="gold" id="studioNewCustomer">Skapa användare</button></div><label>Sök kunder<input id="studioSearch" type="search" placeholder="E-post, band eller företag"></label><div id="studioCustomerList" class="studioCustomerList"></div></section>':"")+'<p class="accountStatus" id="studioAccountStatus" role="status"></p><div class="accountActions"><button class="outline" id="studioLogout" type="button">Logga ut</button></div>';
    $(".accountIdentity").textContent=user.email;
    $("#studioLogout").onclick=logout;
    if(user.isAdmin){
      $("#studioSearch").oninput=renderCustomers;
      $("#studioNewCustomer").onclick=()=>showCustomerForm();
      loadCustomers();
    }
  }
  function showCustomerForm(customer){
    const editing=Boolean(customer);
    $("#studioAccountTitle").textContent=editing?"Redigera kund":"Skapa användare";
    $("#studioAccountContent").innerHTML='<form id="studioCustomerForm"><div class="accountFields"><label>E-post<input id="studioCustomerEmail" type="email" maxlength="254" required '+(editing?"readonly":"")+' value="'+escape(customer?.email||"")+'"></label>'+(editing?"":'<label>Tillfälligt lösenord<input id="studioCustomerPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label>')+'<label>Bandnamn<input id="studioBand" maxlength="200" value="'+escape(customer?.band_name||"")+'"></label><label>Företagsnamn<input id="studioCompany" maxlength="200" value="'+escape(customer?.company_name||"")+'"></label><label>Kontaktuppgifter<textarea id="studioContact" maxlength="1000">'+escape(customer?.contact_details||"")+'</textarea></label><label>Giltig till (valfritt)<input id="studioExpires" type="datetime-local" value="'+escape(datetimeLocal(customer?.expires_at))+'"></label><label class="check"><input id="studioActive" type="checkbox" '+(!editing||customer.active?"checked":"")+'> Kontot är aktivt</label></div><p class="accountStatus" id="studioAccountStatus" role="status"></p><div class="accountActions"><button class="outline" type="button" id="studioBack">Tillbaka</button><button class="gold" type="submit">'+(editing?"Spara ändringar":"Skapa användare")+'</button></div></form>'+(editing?'<section class="accountInvite"><h3>Återställ lösenord</h3><form id="studioResetForm"><label>Nytt tillfälligt lösenord<input id="studioResetPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></label><div class="accountActions"><button type="submit" class="outline">Återställ lösenord</button></div></form><div class="accountActions"><button type="button" id="studioDelete" class="outline danger">Radera konto</button></div></section>':"");
    $("#studioBack").onclick=showAccount;
    $("#studioCustomerForm").onsubmit=async event=>{
      event.preventDefault();
      const expires=$("#studioExpires").value;
      const payload={action:editing?"update":"create",...(editing?{user_id:customer.user_id}:{email:$("#studioCustomerEmail").value,password:$("#studioCustomerPassword").value}),band_name:$("#studioBand").value,company_name:$("#studioCompany").value,contact_details:$("#studioContact").value,active:$("#studioActive").checked,expires_at:expires?new Date(expires).toISOString():null};
      const submit=event.submitter;submit.disabled=true;status("Sparar…");
      try{await StudioAuth.manageCustomer(payload);showAccount();status(editing?"Kunden är uppdaterad.":"Kontot är skapat. Skicka e-post och lösenord till kunden.")}
      catch(error){status(error.message,true);submit.disabled=false}
    };
    if(editing){
      $("#studioResetForm").onsubmit=async event=>{
        event.preventDefault();
        const submit=event.submitter;submit.disabled=true;status("Återställer lösenord…");
        try{await StudioAuth.manageCustomer({action:"resetPassword",user_id:customer.user_id,password:$("#studioResetPassword").value});$("#studioResetPassword").value="";status("Lösenordet är återställt. Kunden måste välja ett nytt vid inloggning.")}
        catch(error){status(error.message,true)}finally{submit.disabled=false}
      };
      $("#studioDelete").onclick=async()=>{
        if(!confirm("Radera kundkontot och alla dess molnprojekt? Detta kan inte ångras."))return;
        const control=$("#studioDelete");control.disabled=true;status("Raderar konto…");
        try{await StudioAuth.manageCustomer({action:"delete",user_id:customer.user_id});showAccount();status("Kundkontot är raderat.")}
        catch(error){status(error.message,true);control.disabled=false}
      };
    }
  }
  async function refresh(){user=await StudioAuth.currentUser();setButton()}
  button.addEventListener("click",async()=>{
    dialog.showModal();
    try{await refresh();if(!user)showLogin();else if(user.mustChangePassword)showPasswordChange();else showAccount()}
    catch(error){user=null;setButton();showLogin(error.message)}
  });
  $("#studioAccountClose").onclick=()=>dialog.close();
  dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
  refresh().then(()=>{if(user?.mustChangePassword){dialog.showModal();showPasswordChange()}}).catch(error=>console.error("Could not load account status:",error.message));
})();
