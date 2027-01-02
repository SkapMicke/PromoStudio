# PromoHub

PromoHub is integrated into PromoStudio as its own page under **Arbetsplats**. Start the combined app from the PromoStudio project root:

```bash
npm start
```
Then open http://localhost:3000. Node.js 20 or later is required.

## Lokal AI-bildgenerering
PromoHub can use Stable Diffusion XL (SDXL) locally. The model is downloaded once (about 7 GB); prompts and optional reference images are sent to the local process.

### Installera på Windows
Kräver Python 3.13, en NVIDIA-grafikkortsdrivrutin med CUDA-stöd och ungefär 8–12 GB ledigt diskutrymme. Kör en gång:
```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\promohub\setup-local-image-ai.ps1
```
Installationen lägger Python-miljön och SDXL-modellen i `%LOCALAPPDATA%\SDM-PromoStudio\image-ai`, inte i projektmappen. När installationen är klar startar du om `npm start`; PromoStudio startar den lokala modellen automatiskt. Första bildgenereringen kan ta en stund när SDXL laddas upp i minnet. Ett referensfoto är valfritt och bearbetas lokalt. När modellen hittar ansikten i referensfotot återställs de från originalbilden efter redigeringen.

På datorer utan fungerande lokal AI-installation visas ett felmeddelande. Vercel-hosting kan inte använda den lokala datorns GPU.

Loggor kan byggas i appen och exporteras som SVG eller transparent PNG. Tryck-PDF kan exporteras i A4 eller A3. Fler sociala format finns i formatväljaren.

## Publicera på Vercel
PromoHub använder PromoStudios rotkonfiguration i `vercel.json`. Vercel bygger Hubens frontend och inkluderar dess API-funktioner automatiskt. Lokal SDXL-bildgenerering kan inte köras på Vercel; molnbaserad bildgenerering är valfri.

För molnbaserad AI-bildgenerering lägger du till dessa environment variables i Vercel:

- `SDM_AI_GENERATE_URL`: HTTPS-slutpunkt som accepterar `POST` med JSON-fälten `prompt`, `theme`, `width`, `height` och `image`, och returnerar `{ "image": "data:image/png;base64,..." }`.
- `SDM_AI_API_KEY`: valfri bearer-token för slutpunkten.

Galleriindexet och den begränsade bildproxyn använder `/api/promohub/simon-gallery` respektive `/api/promohub/simon-image`.

## Konton och projektsynk
Inbjudna användare kan logga in och spara sina projekt mellan enheter. Affischer i PromoStudios **Översikt** är gratis med en centrerad vattenstämpel; en betalinbjudan tar bort vattenstämpeln. Logga in med knappen på startsidan. Endast kontot vars e-post matchar serverinställningen `PROMOHUB_ADMIN_EMAIL` får skicka inbjudningar, och servern verifierar sessionen mot Supabase. Skapa administratörskontot i Supabase Auth och ange dess e-post som `PROMOHUB_ADMIN_EMAIL`; lösenordet ska hanteras i Supabase, inte i källkoden. Konfigurera Supabase Auth e-post/SMTP, stäng av öppen registrering och tillåt `PROMOHUB_SITE_URL` som redirect-URL. Kör `supabase/promohub-projects.sql` i SQL Editor och ange `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `PROMOHUB_ADMIN_EMAIL` och `PROMOHUB_SITE_URL`. Service-role-nyckeln är server-only. Enskilda bilder fortsätter vara gratis och kräver inget konto.

## Nyheter i 1.1
- Simons bilder: 24 album och 1 051 bildreferenser från den offentliga portfolion på https://www.simonsdansmedia.com/portfolio, kontrollerat 28 december 2026.
- Välj ett album, förhandsvisa en bild och använd den som bakgrund eller separat bildlager. Bara referenser sparas i indexet; bilderna hämtas från hemsidan när de används. Försök att använda 1600 px-versionen före eventuell 480 px-fallback.
- Avancerad bakgrundsredigering: zoom, direkt förflyttning med musen, X/Y-position, rotation, spegling, bildpassning, ljus, kontrast, mättnad, nyans, sepia, svartvitt, oskärpa, opacitet, färgöverlägg och vinjett.
- Alla gamla funktioner finns kvar: mallar, lager, bandprofil, projektsparning och export.
- Skapa-menyn innehåller en snabbguide för dansband/country, fler temamallar, en egen loggabyggare, lokal SDXL-bildgenerering och A4/A3-tryck-PDF.

## Uppdatering av bildindex
Appen försöker läsa den offentliga datafilen för galleriet via /api/simon-gallery när bildpanelen öppnas. Uppdateringsknappen gör ett nytt försök. Funktionen tolkar enbart data, inte körbar kod, och kompletterar det verifierade indexet med identifierade nya album/bilder. Om formatet ändras eller källan inte är tillgänglig visas det inbyggda indexet istället. Den kompletta livekopplingen har inte kunnat verifieras mot datafilens faktiska innehåll; ett officiellt JSON-API från hemsidan skulle ge säkrare synk och möjlighet att avlägsna borttagna bilder.

API:t /api/simon-image är en begränsad vidarebefordran enbart av galleriets offentliga 480/1600 px-bilder på simonsdansmedia.com, för användning där direkt bildhämtning från webbläsaren inte fungerar.

## Test
```bash
npm test
```

Projekt och bandprofil sparas fortfarande i webbläsaren. Exportera projektfiler regelbundet.
