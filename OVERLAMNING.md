# Överlämning: molnsessionen 27–30 november 2026

Till Jakob och till nästa Claude, på vilket konto som helst. Här står vad molnsessionen gjorde (Claude i webbläsaren,
inte agenten på din dator), vad du har sagt, vad som är visat och vad jag skulle göra härnäst. Projektets läge står i
`STATUS.md`, metoden för en film i `filmen/METODEN.md` och reglerna i `AGENTS.md`. De hålls aktuella och går före den
här filen där de skiljer sig; den här är skriven en gång, 2026-11-30.

## Kortversionen

- **Rörelsen ska komma ur dockan.** Camilas film med två givar, där dockans film styr Kling 4, fick ditt 5/5. Samma
  sekvens i Hailuo 3 Lite var "skit".
- **Bord, ljus och bakgrund blev snyggast i molnsessionens klipp** den 27 november, eftersom bildmodellen målade
  personen, bordet och kasinot i en och samma bild. Men där fanns ingen grund: bakgrunden var slumpad och går inte att
  byta. Det finns ingen gyllene sås, bara ett val mellan frihet och kontroll.
- **Nästa steg jag föreslår:** gör om film 10 med ankarbilder i ett målat rum (cirka 180–210 krediter). Pröva sedan att
  lyfta ut dealern med sina skuggor mot den rena rumsbilden, så att rum och bord kan bytas efteråt (inga betalda anrop).
  Se "Förslagen som väntar".

## Så fortsätter du på ett annat Claude-konto

Ingenting i en chatt följer med till ett annat konto. Det som bär projektet finns på två ställen som inte hör till
något Claude-konto: GitHub och din dator.

| Följer med | Följer inte med |
| --- | --- |
| Repot på GitHub (`Jakeminator123/casino`, publikt): dokumenten, domarna och den här filen | Den här chatten |
| Allt på din dator: proven, filmerna, liggaren och nycklarna i `.env`-filerna | Molnmaskinens filer, som försvinner när den städas bort |
| Ditt Runway-konto: klippen från 27 november ligger under Assets | Claude Codes minne, som är per konto (här sparades inget) |
| | Molnmiljön med Runways adresser, och kopplingarna till Runway och GitHub |
| | Sidan "Två vägar till dealern", som är privat för det gamla kontot om du inte delar den |

1. **På din dator (enklast):** logga in i Claude Code med det nya kontot (`/login` i terminalen, eller logga ut och in
   i appen). Repot är detsamma, och `AGENTS.md` läses av sig själv.
2. **I molnet (claude.ai/code med det nya kontot):** koppla GitHub med samma GitHub-konto som äger repot och välj
   `Jakeminator123/casino`. Ska en molnsession hämta filmer från Runway behöver miljön släppa igenom
   `dnznrvs05pmza.cloudfront.net`, `d2jqrm6oza8nb6.cloudfront.net`, `img.runwayml.com` och
   `runway-datasets.s3.us-east-1.amazonaws.com`.
3. **Runway:** API-nyckeln ligger på din dator i `filmen/.env.local` och följer datorn, inte Claude-kontot. Vill du
   göra klipp för hand i Runways app genom chatten, som den 27 november, kopplar du Runway i det nya kontot. Det drar
   appens krediter, inte API:ts.
4. **Första meddelandet till nya Claude:**

```text
Läs OVERLAMNING.md i repots rot först, sedan AGENTS.md, PROJEKTET.md, STATUS.md, filmen/METODEN.md och domen/DOMAR.md.
Fortsätt därifrån. Säg vad du har förstått och vad du föreslår innan du lägger något betalt.
```

## Projektet på en minut

- **Målet:** en blackjackdealer som ser ut som en verklig människa, sedd från sju platser, där bord, bakgrund och
  dealer går att byta (`PROJEKTET.md`).
- **Kedjan:** grunddockan spelar rörelser mätta ur filmen av Danilo och Frasse. En persondocka görs per person, och
  dockan filmas genom livebordets kamera. Ankarbilderna av personen görs med GPT Image 2.6, och filmen görs i Kling 4
  med dockans film som förlaga. Sedan efterarbete, din dom och till sist 3D-scenen.
- **Ankarna,** noderna i rörelseschemat: A1 vilan, A2.3 redo vid skon, A2M handbytet (mötet mellan händerna) och
  A3PnCm kort m på plats n. Plats 1 är sedan 2026-11-29 närmast skon. Det som skrevs före det räknar från bildens
  vänster, så plats n där är 8 − n nu.
- **De fyra hårda reglerna** i `AGENTS.md`:
  1. Inget betalt anrop utan ditt ja i chatten.
  2. Nycklar står bara i `.env`.
  3. Filmen av livebordet och dina egna foton lämnar aldrig datorn.
  4. Det du har godkänt raderas inte.

## Vad molnsessionen gjorde

### 27 november: klipp för hand i Runways app

Uppdraget var att göra klipp den manuella vägen i Runways app i stället för API:t. Målet var ett sätt att köra flera
klipp efter varandra genom rörelseschemat, med en start- och en slutpunkt för varje giv. Gratisplanen stoppade film
(du uppgraderade), och molnmiljön fick släppa igenom Runways adresser.

Metoden, ankarkedjan:

1. **En pappersfigur som förlaga.** Frasses lyfta punkter (axlar, händer, fingrar, huvud och kort) räknades genom
   livebordets kamera och ritades platt, bara i ankarögonblicken. Den syns aldrig i filmen.
2. **Ankarbilder.** Nano Banana 2.1 målade personen, bordet och kasinot i en bild efter figuren och ett foto. Den
   första bilden var A2.3. De andra var ändringar av den, så att allt utom händerna och kortet blev lika.
3. **Ett klipp per steg** med första och sista bild (MiniMax H3 Lite, 768p, 4 s, 16 krediter). Rörelsen däremellan var
   modellens egen. Klippen delar bilder och går därför ihop utan synligt hopp: skarvarna mätte 2,6–4 av 255, vilket
   bara är brus.
4. **Takten** rättades efteråt: stillheten trycktes ihop till Frasses takt. Varje ruta vägdes efter hur mycket handen
   rör sig, och första och sista rutan behölls.

| Prov | Vad | Modell | Krediter | Granskarens dom (inte din) |
| --- | --- | --- | --- | --- |
| Tomasz, livekameran | Två klipp utan handbytet, och en tagning på 2 s | MiniMax H3 Lite, WAN 3.0 | 69 | Inte bra: kortet vändes inte, trycket byttes medan det låg platt |
| Tomasz, plats 3 | Samma giv från en spelares plats, med livekamerans klipp som förlaga | Kling 4 | 85 | Ej dömd: samma rörelse, samma fel |
| Den nya mannen, livekameran | Ditt foto, och handbytet A2M som egen bild: A2.3 → A2M → A3P4C1 → A2.3 | MiniMax H3 Lite | 62 | Inte bra: kortet stod still före vändningen, vänsterhanden låg kvar |
| Den nya mannen, plats 3 | Samma giv från plats 3 | Kling 4 | 87 | Inte bra, "kan bli Nja" |
| "Hej John" | Ett pratklipp med svensk röst ("Anton") | Runways pratklipp | 2 | Blev en närbild; tal inlagt i ett färdigt klipp föll |

Tomasz är en framställd person. "Plats 3" är dagens numrering; platsen hette då plats 5. Totalt drygt 300 krediter, ur
appens pott.

Det som blev visat:

- **M som egen bild får handen att vända kortet.** Utan den bytte kortet bara tryck medan det låg platt. Du sa själv
  att M är mötet mellan händerna och att A2.3 → M → A3P4C1 är rätt ordning.
- **Samma giv från en annan vinkel går,** med ankarbilder från den platsen och det första klippet som förlaga i Kling 4.
  Men utseendet målas om, så vinklarna blir inte exakt lika.
- **Utan dockans film fyller modellen tiden själv.** Rörelsen blir mjuk men långsam, och den andra handen gör ingenting.
- **Texten ska bara säga det bilden visar.** Utan "exactly two hands" blev det tre händer.
- **Gemini Omni kunde inte redigera in tal** ("Input asset not found"), och pratklippet blev en närbild.

Det fördes in i repot samma dag: lärdomarna i `PROJEKTET.md` och skillen `runway`, och förslaget att slå ihop sätten
(Kling 4 per steg med dockans film som förlaga). Agenten på din dator byggde vidare på det. I dag är det "Sättet som
gäller" och `filmen/METODEN.md`.

### 29 november: jämförelsen med det ombyggda projektet

- **Sidan "Två vägar till dealern"** (privat på det gamla kontot) visar:
  - de två vägarna steg för steg och en tabell över skillnaderna;
  - rörelseschemat med mina tre klipp som röda streck;
  - kostnaden och tre sätt att få både snyggt och utbytbart.
- **Slutsatsen:** det finns ingen gyllene sås. Projektet hade redan tagit in ankarkedjan och handbytet som egen bild.
- **Kostnaden** för cirka 40 rörelser från sju vinklar, alltså 280 klipp:
  - runt 24 000 krediter med Kling 4 och dockans film, cirka 240 USD via API:t;
  - runt 4 500 krediter med MiniMax, utan dockans rörelse.

  Varje klipp som inte blir bra kostar lika mycket.
- **Dina ord om klippen** står i `domen/DOMAR.md`.

### 30 november: dockans film mot min

Du var förhållandevis nöjd med en film gjord lokalt, som var bra eftersom en docka skapade den. Men min var bättre i
bord och bakgrund. Orsaken är att Camilas ankarbilder är gröna, gjorda för att dealern ska skäras ut, och utskärningen
till vårt bord finns inte än för en hel film. Därav förslagen nedan.

## Förslagen som väntar

1. **Döm det som ligger.** Film 12 (alla sju platser) och Viktors film väntar på din dom (`STATUS.md`).
2. **Det målade rummet mot film 10.** Behåll film 10:s recept exakt och byt bara ankarbilderna:
   1. Måla rummet en gång ur 3D-scenen genom livebordets kamera, så att bordet och rummet kommer ur våra mått och
      bildmodellen bara gör det verkligt (cirka 6 krediter). Du godkänner bilden först.
   2. Gör om Camilas sex ankarbilder med den bilden som rum (cirka 36).
   3. Lägg film 10:s anrop igen, oförändrat utom bilderna (cirka 140–170 i 720p).

   Hoppa över delen i det förberedda provet (661) där MiniMax hittar på rörelsen, och de fem separata klippen. Risken
   är att dockfilmens gröna färg läcker in; då görs dockans film i grått eller i 3D-scenen.
3. **Lyfta ut dealern med skuggorna** (oprövat, inga betalda anrop).
   - **Så går det till:** spara rumsbilden utan dealer. Kameran står still, så skillnaden mellan filmen och den rena
     bilden är dealern och skuggorna som hennes händer kastar på filten.
   - **Det kan bytas:** dealern och skuggorna går att lägga på ett annat bord eller i ett annat rum med liknande ljus.
     Bordet står på samma ställe överallt, eftersom måtten är desamma.
   - **Det kan inte bytas:** ett rum med helt annat ljus kräver en ny film. Rörelsen blir ändå densamma, eftersom
     dockan styr.
   - **Risken:** filmmodellen ritar om bakgrunden lite i varje ruta, så kanterna kan behöva putsas.
4. **Sju vinklar och hela biblioteket,** när en film från en kamera har ditt ja: samma dockfilm från varje kamera, och
   samma målade rum ur 3D-scenen från varje kamera.

Texterna att ge agenten på datorn:

```text
Gör det målade rummet som ett prov mot film 10.
1. Ta en bild av 3D-scenen genom livebordets kamera och låt Nano Banana 2.1 göra den till ett verkligt foto av bordet och kasinorummet. Visa mig bilden innan något mer läggs.
2. Gör om Camilas sex gröna ankarbilder med den bilden som rum.
3. Lägg film 10:s anrop igen, oförändrat utom ankarbilderna (Kling 4, 720p, dockans film som referens).
Hoppa över klippen med MiniMax H3 Max och de fem separata Kling-klippen. Säg priset innan du lägger något.
```

```text
Spara rumsbilden utan dealer. När filmen med det målade rummet finns: lyft ut Camila och skuggorna från hennes händer ur filmen genom att jämföra varje ruta med rumsbilden, och lägg dem på ett annat bord och i ett annat rum ur 3D-scenen. Visa mig resultatet bredvid originalet.
```

## Dina ord som styr, ur chatten

- **27 november:**
  - Rörelseschemat "måste vara det som typ är till grund för allt".
  - "Är detta för svårt eller inte går – ge upp."
  - M "är ändå bara mötet mellan händer", och "A2.3 -> M -> A3P4C1 låter mer som jag hade trott".
  - "De andra vinklarna är inte riktigt likadana."
- **29 november:**
  - Molnsessionens klipp var "så vansinnigt snyggt och bra".
  - Du vill ha ett schema där en sådan giv är en av cirka 40 rörelser, och kunna byta bakgrund, bord och dealer.
  - Projektets filmer blir inte lika naturliga, men en slumpad bakgrund är ingen grund.
- **30 november:**
  - Dockans film är bra "i och med att det är en docka som skapat den", men molnsessionens är bättre i bord och bakgrund.
  - Hur byts bakgrund eller miljö om rummet är målat? Svaret är förslag 3.

## Fällor att känna till

- **Två kreditpotter.** Runways app (kopplingen i chatten) och Runways API (nyckeln på datorn, liggaren och
  fullmakten) är skilda. Klippen från 27 november syns inte i liggaren.
- **Molnmaskinen är tillfällig.** Det som ska bestå committas och pushas, eller skickas till dig som fil. En zip gick
  inte att göra i molnet; filerna skickades en och en.
- **Repot är publikt.** Inga nycklar, privata foton eller annat som inte ska ut.
- **Gamla sökvägar.** Det som skrevs 27 november pekar på mappar från före ombyggnaden (`blackjack-dealer/`,
  `dealer3d/`). I dag ligger allt i `dockan/`, `filmen/`, `personen/` och så vidare.

## Materialet från 27 november

- **Originalen:** klippen och ankarbilderna ligger i ditt Runway-konto under Assets.
- **Det du redan har fått som filer:**
  - ankarbilderna och given från livekameran med Tomasz;
  - tagningen i WAN och pappersfigurens förlaga;
  - given från plats 3 bredvid livekameran;
  - "Hej John";
  - `LASMIG.txt` med hela listan.
- **Skickat med den här överlämningen:** den nya mannens bästa film, med takten rättad, och hans film från plats 3
  bredvid livekameran.
- **Resten** (42 filer i sex mappar) finns i molnmaskinen tills den städas bort. Be om det du vill ha medan sessionen
  lever.
