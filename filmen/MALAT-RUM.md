# Det målade rummet: hur molnsessionens klipp blev naturliga, och förslaget för bord och bakgrund

Skriven 2026-12-02 av molnsessionen (Claude i webbläsaren, inte agenten på Jakobs dator), för en ny agent och för
Jakob. Metoden för en film står i [METODEN.md](METODEN.md), Viktors filmer i [VIKTOR.md](VIKTOR.md) och läget i
[`../STATUS.md`](../STATUS.md). Den här filen säger bara det de inte säger.

## Slutsatsen

- **Molnsessionens klipp den 27 november kändes naturliga av tre skäl:**
  1. Bildmodellen målade personen, bordet, rummet och ljuset i en och samma bild.
  2. Filmmodellen fick hitta på rörelsen själv.
  3. Ingenting klipptes ut och klistrades på.
- **Priset var lika stort:** rörelsen gick inte att styra, bakgrunden var slumpad och ingenting gick att återanvända.
- **Projektets väg är rätt för rörelsen.** Dockan styr Kling 4, och Jakob har gett 5/5 och Bra. Det som saknas är
  utseendet runt dealern: i dag är det grått bakom bordet.
- **Förslaget:** måla plattan som varje film läggs på (bordet genom kameran) till ett riktigt rum med riktigt ljus, en
  gång per kamera. Pröva den först på en film som redan finns, utan nytt anrop. Rörelsen kommer då ur dockan och
  utseendet ur kulissen, och dealern och korten förblir egna lager som går att återanvända.

## Hans ord

- "så vansinnigt snyggt och bra" om molnsessionens klipp, och projektets blir "inte lika snyggt naturligt"; men en
  slumpad bakgrund är ingen grund (2026-11-29).
- Dockans film är bra "i och med att det är en docka som skapat den", men molnsessionens är bättre i bord och
  bakgrund (2026-11-30).
- Molnsessionens sätt "kanske är värd att undersöka, men ska inte vara den enda vägen just nu" (2026-11-30, `../domen/DOMAR.md`).
- Bakgrund, bord och dealer ska gå att byta, och ett schema med cirka 40 rörelser är målet (2026-11-29).

## Det som gav den naturliga känslan

1. **En bild för allt.** Nano Banana 2.1 målade person, bord, rum och ljus på en gång. Ljus, skuggor, reflexer, färg och
   skärpa hör ihop, eftersom inget lager ska passas mot ett annat.
2. **Ankarbilderna var ändringar av den första.** Bara händerna och kortet flyttades, så rummet, ljuset och personen
   var samma i alla bilder. Därför gick klippen ihop utan synligt hopp: skarvarna skilde 2,6–4 av 255, vilket är brus.
3. **Rörelsen var filmmodellens.** Mellan två ankarbilder hittade modellen på rörelsen utifrån allt den har sett av
   riktiga människor. Den gav tyngd, små rörelser i axlar och huvud, mjuk fart, rörelseoskärpa och veck i kläderna.
   Förlagan (en platt pappersfigur ur Frasses punkter) styrde bara ställningen i stillbilderna och kom aldrig in i
   filmen, så ingen stelhet från en docka följde med.
4. **Inget klistrades på.** Det fanns inga kanter, ingen grön färg som läckte och ingen skugga att lägga till; handens
   skugga på filten fanns redan i bilden.

Det som föll med samma sätt:

- **Kortet:** utan handbytet som egen bild bytte kortet bara tryck medan det låg platt. Med M (kortet på kant mellan
  händerna) som egen bild vände handen det.
- **Händerna:** kortet stod still i cirka 3 s före vändningen, vänsterhanden låg kvar på filten och högern blev en klo
  en kort stund.
- **Takten:** modellen fyller sina 4 s, så takten måste rättas efteråt.
- **Vinklarna:** målas om och blir inte exakt lika.
- **Bakgrunden:** är vad bildmodellen hittade på och sitter fast i filmen. Korten på bordet sitter också fast, så varje
  uppställning av kort blir en egen film.
- **Hailuo 3 Lite med dockans film** som referens (film 11, inte molnsessionens sätt: ingen första bild) var "skit".

## Receptet från 27 november

Allt gjordes genom Runways koppling i chatten (`mcp.runwayml.com`), alltså appens krediter och inte API:t. Leveranserna
syns i Jakobs Runway-konto under Assets, inte i liggaren. Kostnad: Tomasz från livekameran 69 krediter, från plats 3
85, den nya mannen från livekameran 62, från plats 3 87, och "Hej John" 2. Platserna är dagens numrering (plats 3 hette
då plats 5).

1. **Förlagan.** Frasses lyfta punkter (axlar, armbågar, händer, fingrar, huvud och kort) räknades genom livebordets
   kamera (`LIVE_CAMERA`: brännvidd 1290,3 bildpunkter, 18,13° nedåt, 0,6175 m över filten, 1728 × 972) och ritades
   platt som en grå figur. Bordet ritades ur `LIVE`, och bara ankarögonblicken togs med: A2.3, A2M och A3P4C1. I dag är
   dockans egen ruta i Dockan (`titta.ts`) en bättre förlaga.
2. **Första ankarbilden (A2.3).** Nano Banana 2.1, 1K, 16:9, cirka 4 krediter. Referenser: `@pose` är förlagan och
   `@face` personens foto. Texten:

   ```text
   Photorealistic still frame from a fixed casino camera, the exact framing, camera angle and layout of @pose. Replace the plain grey mannequin in @pose with the man from @face (the same face, hair, age and clothes), working as a blackjack dealer standing behind the table. Keep every body position of the mannequin exactly: his own left hand (on the right side of the picture) is at the front of the black card shoe, fingertips on the next card, whose red patterned back faces out; his own right hand (on the left side of the picture) rests relaxed on the green felt in front of his body; shoulders and head exactly where the mannequin has them, torso still and leaning a little forward, head bowed and turned a little toward the shoe, eyes down on the table. Turn the flat shapes into a real casino table: green felt, padded dark brown leather rail, seven thin gold printed betting circles, a black card shoe on the right, a small clear acrylic discard holder on the left. Dark, softly lit casino background. No other people, no chips, no cards lying on the felt, no text, no logos.
   ```

3. **De andra ankarbilderna som ändringar av den första** (`@scene`), med `thinkingLevel: high` när händer flyttas.
   - **Handbytet (A2M):**

     ```text
     Edit @scene and keep everything identical: the same man, face, hair, clothes, lighting, background, table, card shoe, discard holder and exact camera framing. Change only his arms, hands, head and the one card, to match the grey mannequin in @pose: the hand-over moment. His left hand has drawn the card out of the shoe and holds it standing upright on its long edge on the felt in front of him, a little toward the shoe, with the card's red patterned back facing the camera. His right hand has come over to meet it: the right index finger rests on the card's top edge and the thumb on its side, ready to take it. He has exactly two hands and two arms; the felt where his right hand was resting is now empty. Head bowed, eyes on the card. The shoe stays exactly where it is with the rest of the deck inside. Exactly one card outside the shoe.
     ```

   - **Kortet på plats 4 (A3P4C1):** kortplatsen var inritad som en vit form i förlagan.

     ```text
     Edit @scene. The man has exactly two hands and two arms. The white card shape drawn on the felt above the middle betting circle becomes a real playing card lying face up flat at exactly that place, size and angle (a red court card). Move his right hand and right forearm (now resting flat on the felt in front of his body, on the left side of the picture): it has just laid that card, as the grey mannequin's right arm in @pose, his index finger resting on the card and the other fingers relaxed. The spot where his right hand was resting is now empty green felt. His left hand stays exactly where it is at the front of the card shoe, holding the next card with its red back out. Head bowed, eyes on the card he just laid. Keep everything else identical: face, hair, clothes, lighting, background, table, shoe, discard holder, camera framing. Exactly one card on the felt.
     ```

   - **Tillbaka vid skon med kortet kvar:** A2.3 med ett kort tillagt på samma ställe, storlek och vinkel som i A3P4C1.
     Utan "exactly two hands" och utan att säga att filten där handen låg nu är tom blev det tre händer.
4. **Ett klipp per steg** i schemat, med första och sista bild: MiniMax H3 Lite, 768p, 4 s, 16 krediter. I kopplingen
   ges första bilden som bilduppdragets `taskId` och sista bilden som dess adress. Texten börjar alltid med:

   ```text
   Locked-off fixed camera, no camera movement, no zoom, one continuous shot.
   ```

   Sedan följer rörelsen i ord, utan tider, och till sist "Always exactly one card outside the shoe" och "Nothing else
   in the room moves". Klippen var A2.3 → A2M (kortet ur skon och upp på kant), A2M → A3P4C1 ("in one quick flick of
   the wrist, tips it over so its face comes up … The card visibly turns over in his fingers") och A3P4C1 → A2.3
   (handen glider hem, kortet orört).
5. **Ihopsättning och takt.** Klippen delar bilder och sätts ihop rakt av. Takten rättades så: varje ruta vägs efter hur
   mycket handen rör sig (minst 0,08, högst 1), vikterna fördelas på mållängderna 0,75, 1,4 och 0,7 s, och första och
   sista rutan behålls. Det gav 2,9 s, Frasses takt.
6. **Samma giv från plats 3.** Ankarbilder från den platsen (en förlaga genom platsens kamera, och ändringar av
   livekamerans bilder) och Kling 4 i 720p med livekamerans klipp som referensfilm, cirka 57 krediter per klipp.
   Rörelsen följde ruta för ruta. En referens som var hopklippt gav ett ryck, och handbytets bild från plats 3 fick fel
   ställning och användes inte.
7. **Övrigt.**
   - **Kortet:** lagades i efterhand på ett ställe. Kortets bildpunkter klistrades in, och fingertoppen rättades med
     kortet vänt 180°: ett klätt kort ser likadant ut åt båda hållen.
   - **Pratklippet** ("Hej John", rösten "Anton") blev en närbild.
   - **Gemini Omni 1.2:** att lägga in tal i ett färdigt klipp föll på "Input asset not found".

## Varför projektets filmer känns stelare

Bedömt ur dokumenten. Molnsessionen har inte sett Viktors filmer; de ligger bara på Jakobs dator.

- **Rörelsen följer dockan nästan ruta för ruta** (likhet 0,96–0,98). Dockans stelhet och små fel blir filmens.
- **Personen görs mot grönt, med platt studioljus,** medan bord och bakgrund görs för sig. Ljus, skuggor, kanter och
  skärpa ska passas ihop i efterhand, och bakom bordet är det i dag grått (`../STATUS.md`, Väntar på dig).
- Det är också vägens styrka. Dealern och korten är egna lager, så ett klipp går att använda vilka kort som än ligger på
  bordet. Med allt målat i filmen skulle varje uppställning bli en egen film: `VIKTOR.md` räknar 3 997 filmstycken från
  sju kameror om varje runda filmas för sig.

## Förslaget (2026-12-02)

Principen: **rörelsen ur dockan, utseendet ur kulissen.** Dealern och korten förblir egna lager. Kulissen är det enda
som målas, och den målas en gång per kamera och godkänns av Jakob.

1. **Beställ inga fler personfilmer innan utseendet är valt.** Viktors tolv filmer från kamera 4 (4 594 krediter) visar
   redan given före grunddockan v1.0. Att göra om biblioteket i ett nytt utseende kostar ungefär lika mycket igen.
2. **Måla plattan.** Plattorna som varje film läggs på är `efterarbete/plattor/platta-bord-ensamt.png` och
   `platta-bord-med-sko.png`, båda 1728 × 972 genom livebordets kamera (receptet står överst i
   `efterarbete/lagg-pa-bord.ts`). Gör om dem till ett riktigt rum med riktigt ljus:
   - **Bordet och skon står kvar på samma bildpunkter.** Kontrollera kanterna mot originalet; mer än cirka 2 bildpunkter
     fel gör att händerna inte möter bordet. Välj ett exakt 16:9-format: GPT Image 2.6 i 2560:1440 är exakt.
     Nano Banana 2.1 i 2752:1536 är det inte och måste beskäras.
   - **Ljuset i rummet ska likna ljuset på personen i filmerna** (mjukt ovanifrån), inte tvärtom: filmerna finns redan.
   - **Kostnad:** cirka 6–10 krediter per bild. Jakob godkänner bilden innan den används.
3. **Gratis prov.** Lägg en film som redan har Jakobs Bra, till exempel Viktors sekvens 02 från kamera 4, på den målade
   plattan med `lagg-pa-bord.ts --platta <målad platta> --egen-sko <målad platta med sko>`. Skuggan läggs redan som en
   kvot på plattan, så den följer med. Visa den bredvid dagens grå version, i normal fart och i närbild. Granska:
   - kanterna kring hår, händer och ärmar;
   - skuggan under händerna;
   - ljusets riktning och färg på huden mot rummet;
   - skärpa och brus;
   - att korten ligger på filten.
4. **Om han ser inklistrad ut** gör ett litet betalt prov, cirka 140–170 krediter i 720p:
   - Gör en kort film (till exempel två givar, 9 s) där personens ankarbilder görs i den målade kulissen, så att han får
     rummets ljus. Dockans film är densamma.
   - Lyft sedan ut dealern och skuggorna mot den rena målade plattan. Kameran står still, så skillnaden mellan filmen och
     plattan är dealern och hans skuggor.
   - Jämför med prov 3. Risken är att filmmodellen ritar om bakgrunden lite i varje ruta, så kanterna kan behöva putsas.
5. **Det som vinner blir receptet.** Först då görs biblioteket om med v1.0 från kamera 4, och sedan de andra kamerorna,
   med kulissen målad genom varje kamera. Ett rum med helt annat ljus kräver nya filmer, men samma rörelse eftersom
   dockan styr. Bord och kort byts fritt.

## Prövat (2026-12-03)

Provet `malad-bakgrund-20261203` i `../domen/prov/`. Version 1 har hans Bra (nr 372, 373 och 385): "Detta är bra! Går
det at göra bättre?". Version 2 (filerna `v2-*`) väntar på hans öga.

- **Version 1** (15 krediter för två bilder): plattorna målade med GPT Image 2.6 Sunburst i 2560:1440, och Viktors
  sekvens 02 lagd på dem. Skon stod cirka 8 bildpunkter fel, och filten fick Dockans tryckta kortramar.
- **Version 2** (15 krediter):
  - **Plattan målas utan de tryckta kortplatserna.** Insatsringarna läggs tillbaka.
  - **Texten säger bordets och skons kanter i procent av bilden,** och den klara biten som en egen remsa.
  - **Den målade bilden rätas styckvis mot plattan** (ett rutnät om 8 bildpunkter). Där händerna möter bordet blev
    felet högst 2,1 bildpunkter, mot 6,4 i version 1.
  - **Dealern får rummets ljus** (`--rumsljus`). Nivå, kontrast, ton, svärta, brus, skärpa, kantljus och skugga mäts
    i den målade plattan mot den grå.
- **Kvar:**
  - Relingens yttre kant är målad 9–13 bildpunkter tjockare. Händerna når den inte.
  - Filmens spårkort ligger kvar på filten när klippen läggs utan `--docka`.
  - Verktyget är inte infört i `efterarbete/lagg-pa-bord.ts`. Det ligger som kod i provets `original/v2/verktyg/`,
    skrivet för `slask/filmen/malad-bakgrund-v2/`, där det kördes.

## Levande rum (2026-12-03)

Hans ord: "om man skulle kunna skapa lite animeringar även för en sån bakgrund som malad-bakgrund-20261203". Provet
`levande-malad-bakgrund-20261203` i `../domen/prov/` väntar på hans öga.

- **Rummets film:** Kling 4 i 1080p, 5 s, den målade bilden med skon som första och sista bild (118 krediter). Gäster
  går förbi långt bak, oskarpa, och kommer fram och går in bakom pelarna; bordet står nästan still. Modellen håller sista
  bilden i sex rutor och har då glidit en aning från den första (1 av 255 där rummet lever).
- **Sammansättningen** (`efterarbete/levande-bakgrund.py`): rummets film rätas mot den rätade plattan (en homografi och
  ett jämnt fält ur första rutan) och färgpassas, och bara det som rör sig byts, mitt bakom dealern; bordet byts aldrig.
  Dealern är version 2:s klipp utskurna i rummets ljus (`--utskuren --rumsljus` med version 2:s kopia av efterarbetet,
  tills rumsljuset är infört i `lagg-pa-bord.ts`), lagda överst med sin täckning, så att gästerna syns genom hårets
  kant. Slingan blir 4,5 s: de upprepade rutorna bort, och de sista sex tonade in i de första.
- **Kvar:** den sista gästen tonas en aning när han går in bakom pelaren till höger (filmmodellens eget slut, ungefär en
  kvarts sekund, där slingans övergång också ligger), kantljuset på dealern är plattans och följer inte en gäst bakom
  honom, och samma gäster går förbi var 4,5:e sekund. En film på 10 s är förberedd (`original/anrop/2-bakgrunden-lever-10s.json`, 235 krediter, inte lagd).

## Materialet från 27 november

- **I Runway:** originalen (ankarbilderna och klippen) ligger i Jakobs Runway-konto under Assets.
- **Hos Jakob:** de ihopsatta filmerna och den bästa, med rättad takt, är skickade till honom som filer.
- **I Git:** inget. Media går in först när den används och är bra.
