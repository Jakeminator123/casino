# lagret

Kartan över allt som lagras i repot, och det enda sättet att radera något av det. Studions sida Biblioteket visar
kartan och kör raderingen (`../studion/server/lager-routes.ts`).

```
lagret/
  karta.ts        kartan: varje ställe där något lagras, vad Git har, vilka register som pekar på det och vem som läser det
  radera.ts       raderingen, för hans klick i studion och för en agent
  kopia.ts        kopian av det som inte ligger i Git och inte går att göra om, till en disk och hem igen
  set-aside.ts    raderingens steg åt sidan, så att ett fel aldrig lämnar något halvt
  write-lock.ts   låset mellan processerna, som alla register skrivs under
  may-leave.ts    vad som får lämna datorn till en tjänst på nätet: prövat på filens verkliga plats på disken
  filmregister.ts filmregistret (../filmen/bibliotek/): formen, läsaren, prövningen mot rörelseschemat och skrivaren
  tester/         lager.test.ts (kartan mot .gitignore, raderingens spärrar), write-lock.test.ts, may-leave.test.ts,
                  kopia.test.ts (vad kopian tar och aldrig tar, hem utan att skriva över),
                  filmregister.test.ts (formen, registren mot dagens schema, aktuell, skrivaren, det automatiska förvalet)
```

Kommandona körs från repots rot.

| Kommando | Gör |
| --- | --- |
| `node lagret/karta.ts` | storlek per ställe och slag, vad inget pekar på, och vad registren (scenens rum och material) pekar på som saknas (`--json` ger samma som data) |
| `node lagret/radera.ts <sak>` | frågan: vad som raderas, följden i hans ord, och om den kräver ett andra klick |
| `node lagret/radera.ts <sak> --ja --vem <namn>` | raderar från disken, för gott |
| `node lagret/kopia.ts` | vad en kopia tar: varje ställe Git inte har och som inte går att göra om (proven, personernas bilder och körningar, liggarna över betalda anrop, det som väntar på honom), utan det Git har |
| `node lagret/kopia.ts <mapp> [--allt]` | kopierar dit, en disk och aldrig en mapp som synkas till nätet; det som redan ligger där hoppas över och inget där tas bort. `--allt` tar också klippen, dockans inspelningar och plattorna |
| `node lagret/kopia.ts --fran <mapp>` | tar hem en kopia: det som saknas läggs in, en fil som finns och skiljer sig lämnas och sägs |

Nycklarna (`.env*`) följer aldrig med en kopia, och filmen av livebordet bara med `--livefilmen` på hans ord. Den
stationära datorn är hemmet (rotens `AGENTS.md`): en kopia därifrån till en disk är säkerhetskopian, och en ny dator
tar hem en kopia innan den börjar.

- **Det som används och är bra ligger i Git, också media:** modellerna och det bordet byggs av
  (`dockan/bygge/modeller/`), scenens media (`scenen/media/`), filmens plattor, och Runways betalda original och
  ankarbilder i filmbiblioteket (`filmen/bibliotek/<person>/<kamera>/`). En mapp öppnas för media med en rad
  sist i `.gitignore` (`!/<mapp>/**`), och kontrollen före push släpper bara igenom media där, högst 50 MB per fil och
  aldrig i `live-bj/` eller `private/`. Kartan och raderingen gäller det som ligger utanför Git: det Git har är aldrig
  en enhet här.
- **Kartan** räknar varje ställe ur sin egen mapp, och filerna som nämner en sak säger var den används (`PEKARE`).
  Det som sparas som referens fast ingen kod läser det (källornas egna dockor) står i `REFERENS`: det räknas inte till
  det inget pekar på.
  En ny mapp med media skrivs in i `PLATSER` och i `.gitignore` i samma steg (testet håller dem mot varandra).
  Ett register vars filer ska finnas på datorn står i `REGISTER` med hur det nämner dem (`scenen/rum.json`: sökvägar i
  `media/`; `scenen/material.json`: varje `file` i `maps`, i `scenen/media/materials/`).
- **Filmregistret** (`filmregister.ts`; registren ligger i Git i `../filmen/bibliotek/<person>/<kamera>.json`) har en
  rad per betald film, ankarbild och klipp. Originalen och ankarbilderna ligger i Git i mappen bredvid registret
  (`../filmen/bibliotek/<person>/<kamera>/`, en fil per rad, med radens id som namn); klippen skärs ur originalen efter
  sin rad och ligger inte i Git. Formen står överst i `filmregister.ts` och i `../filmen/README.md`. Läsaren (`lasFilmregister`) räknar om ett klipp är aktuellt ur radens märke mot dagens
  rörelsefil, prövningen håller varje `skrivs` mot rörelseschemat (`../dockan/rorelsekatalog.json`), och testet håller
  varje register mot dagens schema. En sekvens (`sekvensAv`) är hur klippet skrivs, källan där ett ankare är ett per
  källa (handbytet, dealerns första kort), det filmen själv visar utöver det och filmens klass (originalets `modell` och
  `hojd`); kort som bara ligger på bordet hör inte dit när
  efterarbetet tar bort dem. Ett klipp ur en film gjord ur enbart ankarbilder (originalets `styrd`) har ingen rörelse
  och inget märke. Hans val står på klippraden (`val`): högst ett förval per sekvens, varianter
  bredvid, och bort för ett klipp han har valt bort (det spelas aldrig, raden står kvar och valet går att ångra);
  `valjKlipp` skriver det under låset, och ett nytt förval gör det förra till en variant. Ingen städning tar
  ett förval eller en variant. Där han inte har valt något förval ger `sekvenser` ett automatiskt, räknat när registret
  läses och aldrig skrivet (`spelas`, `automatiskt`, `osakert`): aldrig ett klipp han har valt bort, och efter reglerna i
  `forvalsordning` i tur och ordning: Inte bra sist (dolt blir det inte), gjort efter dagens rörelse, hans Bra (läsaren
  ger varje original och klipp hans bedömning ur `../domen/anteckningar.json`, `bedomning`), det nyaste originalet
  (registrets ordning; delarna av en runda, gjorda efter samma dockinspelning, är lika nya) och den utskurna filen i
  dagens version, som servern skickar in (`utskurna`). Två tagningar som är lika efter alla regler gör förvalet osäkert.
  Kartan räknar det ett register nämner som använt (`PEKARE`): ett prov eller en
  dockinspelning som registret pekar in i kräver hans andra klick för att raderas, och raden står då kvar och pekar på
  det som är borta tills någon rättar registret.
- **Det som avgör en radering läses aldrig som "inget"** (`KanInteLasa`): svarar inte Git (git saknas i PATH, mappen
  `.git` går inte att öppna), eller går hans ord, Beslut, en fil som pekar på något (också scenens rumsregister) eller
  slasken där ett provs original ligger inte att läsa, görs ingen karta och varje radering vägras med just de orden. En fil som en annan process håller en stund (på Windows EPERM, EBUSY,
  EACCES) läses igen i ungefär en sekund först (`write-lock.ts textOrNull`). Bara en fil som inte finns är ingen.
  Tagningarna i Dockan (`dockan/tagningar/`) är små texter som Git får ha: en tagning Git har står fast, och bara de
  andra är saker här. Sidan Dockan tar bort en tagning genom `radera.ts` (`../dockan/editor/tagningar.ts`), och kvittot
  säger då att det var sidan Dockan.
- **Raderingen** sker aldrig av sig själv. Frågan säger följden; det som inte går att göra om gratis, det betalda, det
  koden laddar eller ett register nämner och det som väntar på hans dom kräver ett andra klick. Det Git har, hans
  anteckningar och Beslut, hans sparade utseenden, liggarna över betalda anrop och livebordets film erbjuds aldrig.
  Filerna flyttas först åt sidan (`.runtime/raderas/`), mappens märke skrivs sist i ett steg, och sedan raderas de.
  Ingen radering rättar ett register i dag: ett register som nämner det raderade kräver det andra klicket.
- **Kvittot** står i `.runtime/cleanup/`, en fil per radering (tiden och ett löpnummer), och säger vem som raderade
  och varje fil som gick. En radering som föll och lämnade filer åt sidan får också sitt kvitto: inget är raderat,
  vilka filer som ligger åt sidan och var, och vilka som kom tillbaka. Kommandoraden står alltid som en agent, vad
  `--vem` än säger; som Jakob står bara ett klick från en flik i studion som servern själv håller öppen, och en agents
  sida (`?robot=1`, headless Chrome) eller ett anrop utan sida står som en agents sida.
- **Det en stoppad radering lämnade** rättas av nästa radering och när studion startar. Det som inte går att rätta
  sägs i raderingens svar och överst i Biblioteket: en fil vars plats har fått en ny fil skrivs aldrig över, den
  ligger kvar åt sidan och väntar på hans beslut om vilken som gäller.
  Svepet skriver bara i den utcheckning det körs i: en mapp åt sidan som hör till en annan utcheckning (`.runtime/`
  kopierad med repot, eller repots mapp flyttad sedan dess), eller som inte säger vilken den hör till, lämnas som den
  ligger och sägs som något som väntar på hans beslut. Ett skadat lås på en mapp åt sidan görs om; ett lås eller en
  mapp som inte går att läsa sägs och prövas av nästa svep, aldrig tyst. Går kvittot inte att skriva sägs det i felet.
- **Låset** (`write-lock.ts`, `.runtime/locks/`): hans ord i Prov och Beslut skrivs bara under det (studions sidor, och
  agentens kort i Beslut med `../domen/verktyg/beslut.ts`), den externa domarens tak prövas och bokas under det, liggarna
  över maskinerna hos RunPod läses och skrivs under det (`../filmen/runpod.ts`, i huvudkopian),
  filmregistren skrivs under det (`filmregister.ts skrivFilmregister`), klippen skärs under det, ett i taget per
  person och kamera (`../filmen/klipp.ts`, och klippen från en hyrd maskin flyttas in under samma lås:
  `../filmen/klipp-runpod.ts`), och en
  radering eller ett svep i taget går under raderingens; liggaren över betalda anrop till Runway har sitt eget lås
  (`../filmen/liggare.ts`). Ett register som ett annat program håller väntas ut i ett par sekunder; hålls det längre
  vägras skrivningen med ord (503, `heldFor`) och inget ändras, aldrig tyst. En text skrivs hel eller inte alls
  (`replaceFileSync`, `replaceText`: en tillfällig fil som byter namn, och som tas bort om skrivningen faller).
- **Det som lämnar datorn** (`may-leave.ts`): ett verktyg som skickar en fil till en tjänst på nätet (den externa
  domaren, den hyrda maskinen hos RunPod) frågar här först. Filens verkliga plats avgör (länkar, junctions och `..`
  lösta), och den ska ligga under det verktyget får skicka; inget under en mapp som heter `live-bj` eller `private`,
  ingen nyckelfil och ingen fil med fler än ett namn på disken (en hård länk) släpps. Verktyget läser sedan filen på
  den verkliga platsen, inte på den skrivna. Klippen på en hyrd maskin (`../filmen/klipp-runpod.ts`) skickar ingen
  fil: maskinen klonar det publika repot och läser originalen ur sin klon.
