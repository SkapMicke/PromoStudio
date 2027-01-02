# SimonsDansStudio

## Webbplatsens visning
Pausläget är borttaget i projektet, så sidorna visar nu spelningar och band från `New.json`. För att pausa visningen igen kan regeln `body>*{display:none!important}` läggas till längst ned i `dist/vintage.css`.

En webbapp med statisk HTML/CSS/JavaScript, Canvas PNG-export och Vercel Functions. Spelningarnas reklambilder skapas i webbläsaren; uppladdade original förblir oförändrade. PromoHub innehåller dessutom ett separat designverktyg och valfri bildgenerering.

## Spelprogram
`New.json` är den aktiva källan för spelningar och bandprofiler. `npm run generate:events` skapar `dist/spelningar-data.js` från dess spelningar och bandlista; kommandot körs vid Vercel-driftsättning. Poster vars `publication_status` är `review_required` behåller den markeringen i den genererade kopian.

Spelningar döljs automatiskt när sluttiden har passerat i tidszonen Europe/Stockholm. Saknas sluttid används starttiden; saknas klockslag döljs spelningen efter dagens slut. Övernattningsspelningar använder angivet slutdatum eller dagsskifte. Uppgifterna ligger kvar i `New.json`, och en öppen sida uppdateras automatiskt.

För lokal användning och säker PNG-export, kör `npm start` i projektmappen och öppna http://localhost:3000. Låt terminalen vara öppen medan du använder sidan. Vissa webbläsare blockerar bildexport när sidan öppnas direkt från disk. Webbläsarens lokalt sparade bandprofiler är separata för filadressen och localhost. Externa bildadresser måste tillåta CORS; annars kan bilden laddas upp direkt i bandprofilen.

## PromoHub
Öppna **PromoHub** i menyn under **Arbetsplats** för hela designstudion: mallar, lager, format, bild- och logotypverktyg, Simons bildgalleri, PDF-export och lokal SDXL-bildgenerering. PromoHub visas i en egen vy så dess redigerare och utseende inte påverkar övriga sidor. Projekt och bilder sparas separat i webbläsarens lokala lagring.

På Windows kan lokal bildgenerering installeras med `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\promohub\setup-local-image-ai.ps1`. Den kräver Python 3.13, en NVIDIA-GPU med CUDA-stöd och ungefär 8–12 GB ledigt diskutrymme. Utan den installationen fungerar resten av PromoHub som vanligt. På Vercel kan valfri bildtjänst ställas in med `SDM_AI_GENERATE_URL` och `SDM_AI_API_KEY`; den lokala GPU-modellen körs inte i Vercel.

### Användarkonton och projektsynk
Enskilda bilder är gratis utan konto. Affischer i **Översikt** kan förhandsvisas och laddas ned gratis med en centrerad vattenstämpel; konton som administratören har aktiverat efter manuell betalning får vattenstämpelfria affischer. Logga in med knappen i startsidans övre fält. Endast det inloggade kontot vars e-post matchar serverinställningen `PROMOHUB_ADMIN_EMAIL` ser formuläret för betalinbjudningar, och servern verifierar också den inloggningen. Inbjudna användare kan logga in via samma knapp eller PromoHub och synka projekt mellan enheter. Skapa administratörskontot i Supabase Auth och sätt dess e-post som `PROMOHUB_ADMIN_EMAIL`; lösenordet hanteras där och sparas inte i källkoden. Konfigurera Supabase Auth e-post/SMTP, stäng av öppen registrering och tillåt `PROMOHUB_SITE_URL` som redirect-URL. Kör `supabase/promohub-projects.sql` i Supabase SQL Editor och konfigurera `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `PROMOHUB_ADMIN_EMAIL`, `PROMOHUB_SITE_URL` samt server-only `SUPABASE_SERVICE_ROLE_KEY`. Lägg aldrig service-role-nyckeln i klientkod. Konton är inbjudningsbaserade.

## Installera på telefonen
När webbplatsen är publicerad på en HTTPS-adress kan den läggas till som en webbapp på hemskärmen. Tryck på **Installera appen** på sidan eller använd webbläsarens meny. På iPhone och iPad öppnas sidan i Safari: tryck på Dela och välj **Lägg till på hemskärmen**; välj även Öppna som webbapp om alternativet visas. På Android används webbläsarens alternativ **Installera app** eller **Lägg till på startskärmen**.

Appen hämtar sidan och bilderna över internet och fungerar inte garanterat offline. Lokalt sparade bandprofiler synkroniseras inte mellan enheter och kan vara separata mellan webbläsaren och en installerad webbapp.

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

Kontakt-sidan visar källsidor för spelprogrammet, även extra källor angivna med `source_ids`, och varje vald pressbild/logotyp samt filnamn för Simons gruppbilder. Kör `npm run generate:sources` efter ändringar i källmaterialet; det uppdaterar `dist/source-info-data.js` och bygger om Simon-bildernas källista och kopior. Ta med den genererade källfilen och bildfilerna i `dist` vid publicering.

Vid publicering måste den genererade förteckningen och alla dess bildfiler följa med projektet: de blir offentligt tillgängliga. Vercels byggkommando genererar bara spelprogrammet, inte pressmaterialet; kör därför `npm run generate:press` före varje publicering med ändrat pressmaterial och inkludera de genererade filerna. Kontrollera även plattformens uppladdnings- och lagringsgränser.

## Driftsättning i Vercel
1. Skapa ett Git-repo och lägg in projektfilerna, inklusive JSON-filen. Importera det i Vercel (Framework: Other). Output directory är `dist`; byggkommandot finns i `vercel.json`.
2. Skapa eller använd ett befintligt Supabase-projekt. Kör `supabase/schema.sql` i SQL Editor. Tabellen har RLS, inga anon/authenticated-rättigheter. Skapa en privat bucket för bilder eller ange namnet på din befintliga privata SDM-bucket.
3. Lägg till miljövariablerna från `.env.example` under Vercel Settings → Environment Variables. Använd två olika starka slumpmässiga nycklar (minst 16 tecken). Supabase service role-nyckeln är endast server-side. Deploya om.
4. Gränssnittet använder webbläsarens lokala data. Anslutning till produktionsarbetsytan, filimport och det privata bildarkivet är inte tillgängliga från sidan. Befintliga lokala data påverkas inte av att dessa funktioner har tagits bort från gränssnittet.
## Begränsningar
Servern har en gemensam arbetsyta skyddad med administratörsnyckel, men gränssnittet ansluter inte till den. Lokala bilder är max 2 MB per fil och begränsas av webbläsarens lagringskvot. Inga PNG:er förlagras på servern, de renderas när en spelning visas och när en PNG hämtas.
