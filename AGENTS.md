# casino

Jakobs repo för en studio som framställer blackjackdealrar: en docka spelar rörelser som är mätta ur film av riktiga
dealrar, filmas, och blir film av en person. Publikt på `github.com/Jakeminator123/casino`. Jakob äger allt här och är
inte programmerare: svara på svenska, slutsatsen först, och förklara val i vanliga ord.

Läs `PROJEKTET.md` (målet och kedjan) och `blackjack-dealer/STATUS.md` (läget och nästa steg) innan du börjar. Den här
filen gäller i hela repot och i alla verktyg (`CLAUDE.md` importerar den bara). Varje mapp har en kort `AGENTS.md` med
det som bara gäller där; den går före vid konflikt. Ett anrop direkt mot en modells API läser ingenting själv: skicka
med den här filen och mappens.

## Orden

Ett ord har en betydelse, i kod, data, filnamn och svar.

| Ord | Betyder | Betyder inte |
| --- | --- | --- |
| källa | En riktig dealer i filmen av livebordet: Danilo (ung och smal) och Frasse (med skägg). Allt som är mätt kommer från en källa. | en docka |
| mätning | Det som är sett i filmen, i bildens punkter eller i meter över bordet (`live-bj/data/`). | en rörelse dockan kan spela |
| grunddockan | Den enda dockan (`grund`): ett skelett, en kropp och hela rörelsesamlingen. | Danilo eller Frasse |
| persondocka | Grunddockan skalad efter en persons mått. Den ärver alla rörelser. | personens utseende |
| rörelse | Ett förlopp mellan två ankare: händerna, huvudet och kortet över bordet. Filen säger vilken källa den kommer från och om den är äkta eller riktad om. | en kamera eller en film |
| ankare | En ställning som klipp börjar och slutar i: A1 (vilan), A2.3 (vid skon), A2M (handbytet, ett per källa), A3PnCm (kort m på plats n). | en led i kroppen |
| kamera | Ett läge, en riktning och en lins. Livebordets kamera är mätt; de sex vid spelarnas platser är räknade ur den. | |
| inspelning | Dockans egen film av en rörelse genom en kamera. | en film av en person |
| film | En framställd film av en person, gjord efter en inspelning. | en beställning |
| prov | Det som väntar på hans dom, med sina original (`blackjack-dealer/assets/proofs/<namn>/`). | |
| dom | Hans ord om ett prov eller en film. En domares dom är märkt som inte hans. | en godkänd kontroll |

- **Höger och vänster är dealerns egna** (R och L i skelettet): skon står vid hans vänster, och i bilden från spelarnas
  sida är hans vänster till höger. Det som räknas från den som tittar skrivs ut ("i bilden"). Fram är från dealern mot
  spelarna, upp är från filten (i koden +x dealerns vänster, +y upp, +z fram). Handen har handrygg och handflata.
  Kortet har framsida och rygg, långkanter och kortkanter, och ligger plant eller står på högkant.
- **Platserna: 0 är dealern, 1 är närmast skon,** sedan medurs sett uppifrån till plats 7 vid hans höger. Given går 1
  till 7 och sist dealern. Dealern heter `D` i kod och data (`D.C1`), aldrig `P0`. Det som skrevs före bytet 2026-11-29 och
  står kvar (hans domar och anteckningar, äldre prov, namn på filmer och tagningar) räknar platserna från bildens
  vänster: plats n där är plats 8 − n nu, och plats 4 är densamma.

## Mapparna

| Mapp | Vad det är | Läs |
| --- | --- | --- |
| `blackjack-dealer/` | Studion i webbläsaren (ingången till allt), måtten som allt annat läser, 3D-scenen med bord, sko och rum, dockans rörelsekod och rörelsesamling (`dealer3d/`), och filmens väg: beställa, hämta, granska och döma. | `README.md`, `STATUS.md` |
| `standarddocka/` | Editorn där dockan spelar sina rörelser vid livebordet och filmas, filmens efterarbete, rörelseschemat (`rorelsekatalog.json`) och Jakobs domar (`DOMAR.md`). | `README.md`, `DOMAR.md` |
| `avatar-auto-pipeline/` | Blender-skripten som bygger dockan, livebordet och stolen, och vägen från bilder av en person till en persondocka (`python ny_dealer.py <person>`). Python. | `README-SV.md` |
| `live-bj/` | Mätningen av källorna ur filmen av livebordet: rörelser, blick, kroppar och kameran. Filmen och rutorna ur den stannar på datorn; bara talen i `data/` och verktygen går in i Git. | mappens README |
| `slask/`, `inbox/` | Tillfälligt arbete, och lappar mellan chattar som arbetar samtidigt. Git har bara verktygen. | nedan |
| `.claude/skills/` | Ett arbetsmoment per skill. Läs den som gäller innan du börjar. | `SKILL.md` |
| `.githooks/` | Kontrollen före push. | nedan |

Mapparna lånar av varandra med relativa sökvägar i stället för att kopiera. Spelet ingår inte (Jakob 2026-11-28); det
och den äldre dealerns flöde står i Git under märket `fore-stadningen-20261128`.

## Det som skyddar Jakob

Det här är de enda hårda reglerna. Allt annat i repot är arbetssätt och får ändras när det hindrar.

1. **Pengar.** Inget betalt anrop (Runway, Meshy, OpenAI, RunPod) utan hans ord. Undantaget är fullmakten för
   filmbeställningar i `blackjack-dealer/AGENTS.md`.
2. **Nätet.** Ingen deploy, uppladdning eller radering hos Vercel utan hans ord; ett ja gäller den gången. Push till
   GitHub är inte en sådan publicering: det gör agenten alltid.
3. **Hemligheter.** Nycklar står bara i en `.env` som Git ignorerar. De skrivs aldrig ut, loggas eller läggs i en annan
   fil.
4. **Repot är publikt.** Media som används och är bra får gå in i Git (Jakob 2026-11-28: "Media får gå till publika
   repot - bara inte massa skit som bara är onödigt och inte används"), en mapp i taget, öppnad i `.gitignore` och i
   kontrollen före push i samma steg. Aldrig in i Git utan hans ord: bild, film och röst av riktiga människor (filmen
   av livebordet och allt ur den, hans egna foton i `private/`) och det köpta kortspelspaketet (mappen
   `kortspelspaket-arkiv` bredvid repot). Arbetsfiler, försök och det som är underkänt eller ersatt går aldrig in.
5. **Det som används och är bra raderas inte** (Jakob 2026-11-28: "Jag vill bara att det som används och är bra inte
   ska raderas"): det han har godkänt eller valt och det ett bygge behöver. Allt annat får skrivas över och tas bort,
   också hans domar ("Domar kan visst skrivas över": en ny dom ersätter den gamla) och betald media ("Betald media får
   visst raderas").

## Arbetssätt

- **Ändra fritt** (Jakob 2026-11-26: "DU får ändra ALLT"): kod, mått, byggskript och rörelser, i alla mappar, utan att
  fråga. Säg kort i svaret vad som ändrades.
- **Rätta orsaken.** Ett fel rättas där det uppstår, inte med en lapp ovanpå, ett nytt förbud eller en ny spärr.
- **Visa i stället för att fråga.** Det han ska ta ställning till visas i bild eller film.
- **En oberoende domare dömer först** det som ska visas för honom (en film, en figur, en rörelse, en bild): en
  granskare som inte har gjort det och bara får resultatet och hans egna domar. Svaret till Jakob säger vad domaren
  sa, märkt som inte hans ord. Hur: skillen `doma`.
- **Git sköter agenten.** Jakob använder inte Git. När arbetet är kontrollerat: committa dina egna filer med ett kort
  meddelande om vad och varför, och pusha till `main`. Ingen force-push och ingen `--no-verify`.
- **Kontrollen före push** (`.githooks/pre-push`; installeras per utcheckning med `node .githooks/check.ts --install`,
  körs i förväg med `node .githooks/check.ts`, med `--alla` över varje fil Git har) stoppar hemligheter, media, filer
  över 5 MB, sökvägar till en viss dator och maskindata som sökningen ser, och kör testerna på det som skickas. Är den
  röd rättas orsaken.
- **Tester** skrivs för det som ska bestå: publiceringsskyddet, hans domar och register, beställningarna och
  kontrakten mellan mapparna. Ett rött test som inte skyddar något av det tas bort; säg vilket i svaret.
- **Städa i samma steg.** Ta bort det ändringen gjorde överflödigt (kod som inget anropar, ersatta filer, egna
  tillfälliga filer) och rätta dokumenten som ändringen gjorde fel. En sak står på ett ställe och beskriver det som
  gäller nu; historien står i Git. Ett verktyg lägger aldrig undan en äldre version eller en kopia i en mapp Git har,
  och ett register pekar bara på det som finns.
- **Ta bort det som saknar läsare, efter kontroll.** En gammal del tas bort när det som läste den har bytt väg och
  det är kontrollerat att varken körning, bygge, register eller hans sparade val behöver den. En tom sökträff räcker
  inte: namn byggs ihop i koden och sökningen döljer maskindata.
- **Ingen viss dator.** Repot ska gå att klona till valfri mapp: ingen kod eller text pekar på en användare eller en
  disk, och det som bara finns på en dator får inte vara något koden kräver.

## Måtten och rörelseschemat

- **Livestandarden är den enda standarden** (Jakob 2026-11-27: "enbart utgå från vy/vinkel/riktningar/storlekar och
  annat som fanns i videon"): kameran, bordet, skon, korten och kortplatserna som de är mätta ur filmen av livebordet,
  och rörelserna lyfta ur samma film. Utseende (bakgrund, duk, ljus) läggs ovanpå och ändrar aldrig måtten.
- Måtten har en källa, koden: kameran, bordet, skon och kortplatserna i `blackjack-dealer/src/table-live.ts`, kortet i
  `src/space.ts`, dockans mått i `blackjack-dealer/dealer3d/src/doll.ts`, en persons i
  `avatar-auto-pipeline/personer/<person>.json`, och rörelsernas takt i `dealer3d/data/lyft-*.json`. Ett mått ändras
  där, aldrig i ett dokument. `MATT.md` skrivs av `node matt.ts`, aldrig för hand.
- Rörelseschemat står i `standarddocka/rorelsekatalog.json`: ankarena, stadierna (vad dealern gör: VILA, REDO, GIV,
  TILLBAKA …) och rörelserna, med vilka som finns och vilka som saknas. En ny rörelse skrivs in där.

## Tillfälligt, producerat och radering

- Arbetsfiler, försök och hjälpskript ligger i `slask/<projekt>/<uppgift>/`, aldrig bland koden. Ta bort din mapp när
  du är klar; det som har stått orört i tre timmar raderas av sig självt.
- Det som produceras (filmer, bilder, modeller) raderas som regel. Kvar blir det som väntar på hans dom, i ett prov,
  och det han har godkänt, i mappens mediemapp. Underkänt, bortvalt och ersatt raderas genast av den som gjorde det.
- Var allt lagras står i kartan `lager.ts` i roten; en ny mapp med media skrivs in där (ett test håller kartan mot
  `.gitignore`).
- **Radera med verktyget:** `node blackjack-dealer/tools/lager-remove.ts <sak>` visar frågan och följden, och `--ja
  --vem <namn>` raderar från disken. Det som är underkänt, ersatt eller oanvänt raderar agenten själv, också betalt;
  det som används och är bra bara på hans ord. Hans klick i studion går samma väg.

## Sökningen och det som inte får läsas

`.gitignore` och `.ignore` i roten styr sökningen. `.ignore` döljer det Git har men ingen sökning ska vada igenom
(maskindata, rörelsernas rutor, filmregistret): en tom sökträff betyder inte att filen saknas, läs den med sin sökväg.
Kontrollen före push säger till när en ny sådan fil saknas där.

Vad en agent inte får läsa alls står lika i `.claude/settings.json` och `.cursorignore`: nycklarna, hans foton i
`private/`, modeller och andra binärer, och filmen av livebordet. En film under `live-bj/` flyttas och kopieras aldrig.
Inställningen i `.claude/` ändrar bara Jakob själv.

## Flera chattar och underagenter

- Kör `node inbox/inbox.ts` när du börjar och före en commit, säg vilka filer du tar med `node inbox/inbox.ts skriv
  <namn> "<text>"`, och ta bort lappen med `klar` när arbetet är pushat. En fil en annan chatt har tagit rör du inte.
- **En chatt i taget väljer filer, committar och pushar.** Ett större arbete och varje underagent som skriver får en
  egen arbetskopia bredvid repot (`git worktree add ../casino-wt-<namn>`), så att studion aldrig visar ett halvfärdigt
  träd; huvudagenten läser ändringen, slår ihop den och pushar.
- Rendering i Blender och headless Chrome körs en i taget, under låset
  `slask/blackjack-dealer/gpu-och-headless.lock` (skapa det, skriv vem du är, ta bara bort ditt eget). Blender körs
  utan fönster (`blender -b`); rör aldrig ett Blender-fönster som redan är öppet.
- En underagent får ett uppdrag som bär det den behöver: målet, filerna, reglerna, hur arbetet kontrolleras och vad
  som ska rapporteras. Parallella underagenter får skilda filer. En snabb och enklare agent får bara en smal uppgift
  med ett facit, och den som äger en genererad samling (rörelsefilerna) är ensam om att skriva i den.
- Spara tokens: sök fram stället innan du läser, läs avsnitt i stället för hela filer, och ta en ny chatt för en ny
  större uppgift.
