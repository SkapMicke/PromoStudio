# SimonsDansStudio

## Webbplatsens visning
Pausläget är borttaget i projektet, så sidorna visar nu spelningar och band från `New.json`. För att pausa visningen igen kan regeln `body>*{display:none!important}` läggas till längst ned i `dist/vintage.css`.

En webbapp med statisk HTML/CSS/JavaScript, Canvas PNG-export och Vercel Functions. Spelningarnas reklambilder skapas i webbläsaren; uppladdade original förblir oförändrade. PromoHub innehåller dessutom ett separat designverktyg och valfri bildgenerering.

## Spelprogram
`New.json` är den aktiva källan för spelningar och bandprofiler. `npm run generate:events` skapar `dist/spelningar-data.js` från dess spelningar och bandlista; kommandot körs vid Vercel-driftsättning. Poster vars `publication_status` är `review_required` behåller den markeringen i den genererade kopian.

Översikten beskriver var spelinformationen sammanställs och länkar till källförteckningen i Kundportalen. Besökare uppmanas kontrollera aktuella uppgifter hos arrangören.

I **Kundportal** kan besökaren lämna förslag eller be om specialdesign via ett formulär. Uppgifterna skickas till en Discord-kanal och innehåller e-postadressen så att Simon kan svara. Formuläret tar inte emot bilagor. Vanliga frågor öppnar besökarens e-postapp; ingen e-post skickas automatiskt från webbplatsen.

För att ta emot formulären: skapa en **privat** Discord-kanal, välj kanalens **Redigera kanal → Integrationer → Webhooks**, skapa en webhook och kopiera dess webbadress. Lägg den som `CUSTOMER_DISCORD_WEBHOOK_URL` i Vercels miljövariabler för Production och deploya om. Webhook-adressen är hemlig och ska aldrig läggas i klientkod, versionshantering eller delas. Om den läcker, ta bort webhooken i Discord och skapa en ny. Testa formuläret efter driftsättning. Utan en giltig webhook visas ett fel och besökaren kan istället använda e-post eller telefon.

För anonyma aktivitetsnotiser: skapa två separata Discord-webhooks och ange dem som `DISCORD_DOWNLOAD_WEBHOOK_URL` respektive `DISCORD_VISIT_WEBHOOK_URL` i Vercels miljövariabler. Den första meddelar när någon begär en bildnedladdning från reklambilderna, spelplansaffischen eller PromoHub. Den andra meddelar tio sekunder efter att sidan öppnats; samma webbläsarflik skickar högst en besöksnotis per session. Webhook-meddelandena innehåller bara sidvy eller bildtyp och, för spelningar, band och datum. De innehåller inte IP-adress, namn, e-post eller kakor. Lägg aldrig webhook-adresserna i klientkod eller versionshantering. För lokal körning behöver båda variablerna vara satta i terminalens miljö innan `npm start` körs.

Formulär- och aktivitets-API:erna är offentliga och kan utsättas för skräppost. Ställ in hastighetsbegränsning för `/api/customer-request` och `/api/site-activity` i Vercel Firewall innan funktionerna används offentligt.

Spelningar döljs automatiskt när sluttiden har passerat i tidszonen Europe/Stockholm. Saknas sluttid används starttiden; saknas klockslag döljs spelningen efter dagens slut. Övernattningsspelningar använder angivet slutdatum eller dagsskifte. Uppgifterna ligger kvar i `New.json`, och en öppen sida uppdateras automatiskt.

För lokal användning och säker PNG-export, kör `npm start` i projektmappen och öppna http://localhost:3000. Låt terminalen vara öppen medan du använder sidan. Vissa webbläsare blockerar bildexport när sidan öppnas direkt från disk. Webbläsarens lokalt sparade bandprofiler är separata för filadressen och localhost. Externa bildadresser måste tillåta CORS; annars kan bilden laddas upp direkt i bandprofilen.

## PromoHub
Öppna **PromoHub** i menyn under **Arbetsplats** för hela designstudion: mallar, lager, format, bild- och logotypverktyg, Simons bildgalleri, PDF-export och lokal SDXL-bildgenerering. PromoHub visas i en egen vy så dess redigerare och utseende inte påverkar övriga sidor. Projekt och bilder sparas separat i webbläsarens lokala lagring.

På Windows kan lokal bildgenerering installeras med `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\promohub\setup-local-image-ai.ps1`. Den kräver Python 3.13, en NVIDIA-GPU med CUDA-stöd och ungefär 8–12 GB ledigt diskutrymme. Utan den installationen fungerar resten av PromoHub som vanligt. På Vercel kan valfri bildtjänst ställas in med `SDM_AI_GENERATE_URL` och `SDM_AI_API_KEY`; den lokala GPU-modellen körs inte i Vercel.

### Vattenstämpel och valfritt kontoläge
Som standard är inloggning och kontoadministration avstängda. Affischer i Översikt, spelplansaffischer och affischer från PromoHub får texten **Skapad med SimonsDansStudio.se** i förhandsvisning och export. Projekt sparas lokalt på enheten. Befintliga konton, molnprojekt och lokala kontoprojekt raderas inte; de visas igen när kontoläget återaktiveras.

För att återställa inloggning, projektsynk och den tidigare vattenstämpeln: ange `STUDIO_ACCOUNTS_ENABLED=true` i Vercels miljövariabler för Production och deploya om. Ta bort variabeln eller sätt den till `false` och deploya om för att återgå till standardläget. För lokal utveckling måste variabeln anges innan `npm start` körs. Inställningen stänger webbplatsens kontofunktioner och kund-API, men ändrar inte Supabase Auth-inställningarna eller återkallar redan utfärdade Supabase-sessioner.

### Användarkonton och projektsynk i kontoläget
Affischer i **Översikt** är gratis med vattenstämpel. Logga in på startsidan som administratör och välj **Skapa användare** efter betalning. Ange e-post, tillfälligt lösenord och kunduppgifter; skicka inloggningsuppgifterna till kunden på ett säkert sätt. Kunden måste välja ett nytt lösenord vid första inloggningen. Administratören kan söka, redigera, avaktivera, förlänga och radera kunder samt återställa lösenord. Radering tar också bort kundens molnprojekt.

Kör först `supabase/promohub-projects.sql` och därefter `supabase/promohub-customers-migration.sql` i Supabase SQL Editor. Migreringen bevarar befintliga projekt och Auth-användare, men konton utan en kundpost (utom administratören) får inte tillgång till molnprojekt förrän de lagts in som kunder. Stäng av öppen registrering i Supabase Auth. Skapa och bekräfta administratörskontot i Supabase Authentication och ange dess e-post i `PROMOHUB_ADMIN_EMAIL`. Konfigurera även `SUPABASE_URL`, `SUPABASE_ANON_KEY` och server-only `SUPABASE_SERVICE_ROLE_KEY` i Vercel och deploya om. Variabelnamnen accepterar både nya `sb_publishable_`/`sb_secret_`-nycklar och äldre `anon`/`service_role`-nycklar. Ingen SMTP eller e-postinbjudan behövs. Lägg aldrig den hemliga nyckeln i klienten eller versionshantering.

Adminpanelen skapar nya Auth-konton och kan inte automatiskt koppla ett befintligt Auth-konto. För en tidigare kund: öppna Supabase Table Editor, skapa en rad i `studio_customers` med kundens Auth-`user_id` och e-post, och låt `must_change_password` vara `true`. Därefter kan uppgifter och ett nytt tillfälligt lösenord anges i adminpanelen. Lägg inte till administratören som kund.

Samma inloggning gäller i PromoHub. Projekt skyddas med RLS för ägare med aktiv, giltig åtkomst. Tidigare lokalt sparade projekt finns kvar separat på enheten och laddas inte automatiskt upp till ett nytt konto. Eftersom affischerna renderas i webbläsaren är vattenstämpeln inte ett tekniskt kopieringsskydd.

Om Supabase eller servern avbryts mitt i ett lösenordsbyte kan kontot av säkerhetsskäl förbli låst för fler lösenordsändringar. Kontrollera först att ingen ändring fortfarande pågår och återställ sedan `password_in_progress` till `false` för just den berörda raden i `studio_customers` via Supabase Table Editor. Återställ därefter kundens tillfälliga lösenord i adminpanelen. Kundens projektåtkomst är blockerad tills ett nytt lösenord valts.

## Spelningar och reklambilder
Spelningarna och banden hämtas från `New.json`, inte från sidans lokala lagring. Lokalt sparade bandprofiler och bilder bevaras; nya band från JSON-filen läggs till utan att befintliga profiler skrivs över.

Vyn **Dubbeldanser** samlar spelningar där exakt två olika band har samma datum, dansställe, ort och speltid. Varje nonstopkväll visas med en gemensam affisch där båda bandens namn och tillgängliga bilder/logotyper ingår. Saknas en designs bild för ett band används bandets övriga bildmaterial; i Simon-designen väljs i första hand bandets vanliga bild. Om inget bildmaterial finns visas bandets namn i en markerad ruta. Spelningar med olika tider, fler än två band eller utan angiven tid grupperas inte.

Under **Bandprofiler** kan en spelplansaffisch skapas för ett band och en vecka, månad, sommar eller ett helt år. Välj automatiskt bildmaterial, bandbild eller logotyp; valet kräver att motsvarande bild finns för bandet. Finns flera bandbilder eller logotyper kan du välja mellan dem. Veckan går från måndag till söndag och sommaren omfattar juni–augusti. Alla spelningar i perioden visas i datumordning och inställda spelningar märks ut. Affischen anpassar sin höjd och använder vid behov två kolumner för att få plats med spelningarna på en PNG-bild. Vid mycket stora program kan en kortare period behöva väljas. Innehållet bygger på den inbyggda spelplanen och uppdateras inte automatiskt.

Klicka på en reklambild för att förhandsvisa och ändra dess bakgrund. Välj originalet eller något av de färdiga temana Country, Dansbana och Stjärnkväll. Du kan också välja en färg eller ladda upp en egen JPG-, PNG- eller WebP-bild på högst 2 MB; för spelningar på Birka finns även en färdig Birka-bild. Bakgrundsbilden centreras, beskärs till formatet och mörkas för att texten ska synas. Valet gäller bara den designen och spelningen, följer med vid PNG-export och försvinner när sidan laddas om. Originalbakgrunden kan återställas i redigeraren. Birka-bilden i `dist/pressmaterial-auto/birkajpg.jpg` måste följa med vid publicering; kontrollera bildens användningsrättigheter och eventuell fotografkreditering.

PNG-exporten skapas med tre gånger förhandsvisningens bredd och höjd för skarpare bilder (affisch 4:5 blir 3240 × 4050 pixlar). Det gäller alla designer, format och bildkällor, även egna bilder och logotyper. Resultatets detaljrikedom begränsas fortfarande av originalbildens kvalitet. Varje spelning har även en separat liggande Facebook-bild på 1200 × 630 pixlar.

## Pressmaterial
Bandmaterial i `Bandfoton/SDM-Pressmaterial-20271`, `SDM-Pressmaterial-20272` och `SDM-Pressmaterial-20273` kopplas automatiskt till bandprofilerna och reklambilderna. För varje band väljs den första godkända bilden i kategorin `Pressbilder` och en standardlogotyp i `Logotyper` enligt bandets `KALLOR.json`; PNG föredras för logotyper. Saknas en godkänd pressbild kan presentationsmaterial med bekräftad användningsrätt användas. Godkända bildvarianter och logotyper kan också väljas till spelplansaffischer. Vita bakgrunder som når logotypens ytterkant görs genomskinliga i affischerna; vita detaljer som är omslutna av logotypen bevaras. Om webbläsaren blockerar åtkomst till bildens pixlar visas originalet i stället, och en varning skrivs i webbläsarens konsol. Öppna sidan via localhost eller använd en bildkälla som tillåter CORS för transparens och PNG-export. Material används endast om det är bekräftat pressmaterial, har dokumenterad CC BY- eller CC BY-SA-licens, eller har bekräftad användningsrätt från användaren. De tre grunddesignerna använder bandbild, logotyp respektive båda. Om en designs huvudbild saknas visas standardutseendet; i den tredje designen visas logotypen ändå om den finns. Egna bilder och logotyper som valts i en bandprofil har företräde.

Även bilder som användaren bekräftat användningsrätt för kan anges med `user_authorized: true` i bandets `KALLOR.json`. De redovisas inte som verifierat pressmaterial. När bildmaterialet eller spelprogrammets band ändras, kör `npm run generate:press` och ladda om sidan. Kommandot kopierar utvalda filer till `dist/pressmaterial-auto` och skapar `dist/pressmaterial-data.js`; originalen ändras inte. Automatiken väljer inte nödvändigtvis den senaste bilden. Kontrollera källornas användningsvillkor och eventuell fotografkreditering.

Fotot av Nick Borgen från 2013 är licensierat under CC BY 2.0. Fotograf, beskärning, bildkälla och licens anges vid bandprofilen och på affischer där fotot används.

Bilderna av Bhonus, Boogart och Erik Lihm från Wikimedia Commons är historiska konsertfoton under CC BY-SA 4.0, inte verifierade pressbilder. Fotograf, källa, licens och bearbetning anges när bilderna används. Bearbetningar måste delas under samma eller kompatibel licens; kontrollera att övrigt material i affischen får användas på de villkoren innan den publiceras.

Godkända gruppbilder från `Bandfoton/Simonsdansmedia` kan också användas i en separat design för band med en gruppbild. Kommandot `npm run generate:simon-photos` väljer en bild vars filnamn innehåller `grupp` eller `group` per bandmapp, kopierar den till `dist/simonphotos` och skapar `dist/simonphotos-data.js`. Endast de utvalda kopiorna behöver ingå i publiceringen.

Kundportalen visar källsidor för spelprogrammet, även extra källor angivna med `source_ids`, och varje vald pressbild/logotyp samt filnamn för Simons gruppbilder. Kör `npm run generate:sources` efter ändringar i källmaterialet; det uppdaterar `dist/source-info-data.js` och bygger om Simon-bildernas källista och kopior. Ta med den genererade källfilen och bildfilerna i `dist` vid publicering.

Vid publicering måste den genererade förteckningen och alla dess bildfiler följa med projektet: de blir offentligt tillgängliga. Vercels byggkommando genererar bara spelprogrammet, inte pressmaterialet; kör därför `npm run generate:press` före varje publicering med ändrat pressmaterial och inkludera de genererade filerna. Kontrollera även plattformens uppladdnings- och lagringsgränser.

## Driftsättning i Vercel
1. Skapa ett Git-repo och lägg in projektfilerna, inklusive JSON-filen. Importera det i Vercel (Framework: Other). Output directory är `dist`; byggkommandot finns i `vercel.json`.
2. Skapa eller använd ett befintligt Supabase-projekt. Kör `supabase/schema.sql` i SQL Editor. Tabellen har RLS, inga anon/authenticated-rättigheter. Skapa en privat bucket för bilder eller ange namnet på din befintliga privata SDM-bucket.
3. Lägg till miljövariablerna från `.env.example` under Vercel Settings → Environment Variables. Använd två olika starka slumpmässiga nycklar (minst 16 tecken). Supabase service role-nyckeln är endast server-side. Deploya om.
4. Gränssnittet använder webbläsarens lokala data. Anslutning till produktionsarbetsytan, filimport och det privata bildarkivet är inte tillgängliga från sidan. Befintliga lokala data påverkas inte av att dessa funktioner har tagits bort från gränssnittet.
## Begränsningar
Servern har en gemensam arbetsyta skyddad med administratörsnyckel, men gränssnittet ansluter inte till den. Lokala bilder är max 2 MB per fil och begränsas av webbläsarens lagringskvot. Inga PNG:er förlagras på servern, de renderas när en spelning visas och när en PNG hämtas.
