# Personen: från bilder till en persondocka

Vägen från tre bilder av en person till hennes docka, hennes rörelser, dockans film och de färdiga anropen till
Runway. De tre bilderna kan göras ur personens egna foton (steg 0). Det finns ett kommando, `ny_dealer.py`.
Kommandona skrivs från repots rot.

```
personen/
  ny_dealer.py           en ny dealer ur bilder, en rad
  nyckelbilder.py        en film ur bara ankarbilderna, med andra filmmodeller än Kling 4 (läser en omgång av ny_dealer.py)
  skydd.py               det verktygen här delar: namnens form, att det de skriver ligger på verklig plats i sin egen mapp,
                         registrets skrivlås, låset för grafikkortet, att programmen de startar inte öppnar fönster, och
                         kännetecknet sist i ett anrops namn (body och innehållet i filerna det skickar)
  matt-ur-bilder/        måtten ur de tre bilderna (ny_dealer.py steg 1): matt_ur_bilder.py, personmatt.py, sam_bild.py
  personer/<namn>.json   en persons mått ur bilderna, bara tal (i Git när det finns några)
  bilder/<namn>/         inte i Git: personens tre bilder (1-portratt, 2-helfigur, 3-halvfigur), och i kalla/ hennes egna
                         foton när bilderna görs ur dem (steg 0)
  korningar/<namn>/      inte i Git: det en körning gör (foton/ med standardbildernas anrop och de omskalade källfotona,
                         matt-ur-bilder/ med mätningens arbete och ritning, dockfilm/ med dockans film, rutorna och anropen)
  personer.ts            läsningen bakom studions sida Avatarer (GET /api/personer), samma svar som --lage
  tester/                kontraktet mellan sidan Avatarer och --lage, dockans namn, anropen som steg 0 och 6 skriver och
                         deras namn i liggaren, kroppsprovets spärr före steg 5–6, när ett sparat SAM-svar duger, valet
                         av kamera, anropen nyckelbilder.py skriver, namnen och platserna verktygen skriver i, registret
                         och dess lås, låset för grafikkortet, och programmen verktygen startar
```

Personerna i `bilder/` är framställda, inga riktiga människor. Ett foto av en riktig person läggs där bara på Jakobs
ord, och går aldrig in i Git. Steg 0 skickar källfotona till bildmodellen när anropen läggs: också det bara på hans
ord. Visar fotona bara ansiktet (`--bara-ansiktet`) är kroppen i standardbilderna bildmodellens gissning, och måtten
steg 1 läser ur dem en vanlig vuxen kropps.

## Kommandot

Gratis och här på datorn fram till de färdiga anropen:

```text
live-bj\python\.venv\Scripts\python.exe -I personen/ny_dealer.py <person> [--namn <docka>] [--utseende "<på engelska>"] [--prov <provmapp>] [--aleph] [--ankarklipp [--fran-vilan] [--fart 0.5] [--en-film [--plats 4,6] | --bara-ankarbilder] [--upplosning 720p] [--kamera plats1] [--till-biblioteket]] [--kalla frasse] [--trots-kroppen]
live-bj\python\.venv\Scripts\python.exe -I personen/ny_dealer.py <person> --steg 0 --utseende "a man" [--bara-ansiktet]
```

Med `--ankarklipp` görs given som klipp mellan ankarbilder, med dockans film som referensfilm. Dockans tagning är
beställningens (Jakob 2026-12-03): korten är ett lager, så att ett kort finns från att det delas ut tills handen har nått
nästa ankare och sedan inte (inget tvättas bort ur filmen efteråt), och referensfilmen skärs ur samma tagning i
filmmodellens 24 bilder/s. De små rörelserna (andning, huvud, hand, kropp, blinkningar) är med i tagningen med ett fast
frö, som i tagningen bakom film 16, och är noll i ankarrutorna; `--utan-liv` stänger av dem. `--fran-vilan` tar hela sekvensen från vilan till vilan (fyra ankarbilder, fyra klipp; det
sista går från kortet hem till vilan, och vilan igen är samma bild), `--fart 0.5` låter dockan spela stegen i halv fart,
och `--en-film` skriver i stället en enda film med alla stadier, med hela tagningen som referensfilm, och
`--bara-ankarbilder` en enda film genom ankarbilderna utan referensfilm. De tre sista görs i en egen omgång (`--omgang
<namn>`) och tar ankarbilderna ur den första. Med `--en-film --plats 4,6` har filmen flera givar, platserna i den ordning
korten ges: första givens ankarbilder som mellanbilder och vilan med det sista kortet som sista bild. `--upplosning
720p` gör filmen och klippen i 720p (förvalet är 1080p).

**Ankarbilderna** görs en gång per person och kamera och tas först ur personens bibliotek
(`../filmen/bibliotek/<person>/<kamera>.json`): samma ankare och bord, samma grundmin, inte Inte bra, hans Bra först, och
gjord efter samma ruta av dockan som nu. Bara de som saknas där får ett anrop, och en ny har inga liggande kort utom det
som just har landat, så att den tjänar i varje sekvens genom ankaret. När de är hämtade och sedda sparar
`--till-biblioteket` dem där, med dockans ruta bredvid.

**Ur bara ankarbilderna, med andra modeller** (`nyckelbilder.py`, Jakob 2026-11-30: "se om alternativa sätt finns"): ur en
omgång gjord med `--ankarklipp --fran-vilan` skriver `python personen/nyckelbilder.py <person> --prov <provmapp>` filmer
från vilan till kortet på platsen (A1, A2.3, A2M, A3PnC1) utan dockans film: Kling 4 som en film genom alla fyra
bilderna, och Gemini Omni 1.2 Flash, Kling O3 och Veo 3.1 Fast som ett klipp per steg med första och sista bild
(`--modell`, `--till`, `--upplosning`). Anropen och `kostnad.json` hamnar i omgångens `anrop/nyckelbilder/`; skriptets
huvud säger resten. Ankarbilderna är omgångens, också de som togs ur biblioteket (`kostnad.json` ankarbilder, med den
skalade bilden i `kbild`).

Givarna i filmen är standardgiven, Danilos. `--kalla frasse` gör filmen med bara Frasses givar till de valda platserna
(`--ankarklipp --fran-vilan --en-film --plats 3,4,6 --kalla frasse --omgang frasse`): vilans och skons ankarbilder tas
ur biblioteket eller en tidigare omgång, handbytets (A2M, ett per källa) och landningens görs nya där dockan står
annorlunda, och `kostnad.json` säger vilka (`kalla`).

Dockan filmas genom livebordets kamera. `--kamera plats1` (eller `plats2`, `plats3`, `plats5`, `plats6`, `plats7`; `spel`
är livebordets och förvalet, och `plats4` är den) filmar i stället genom den platsens kamera, en spelares vy därifrån
(`../standarden/kameror.ts`), i en egen omgång: `--ankarklipp --fran-vilan --en-film --plats 4,6 --kamera plats1 --omgang
plats1`. Omgången säger sin kamera, steg 6 läser den, och ankarbilderna görs nya för den kameran: de tas aldrig ur en
omgång genom en annan. Det texterna säger i bildens termer räknas ur den valda kameran. Efterarbetet (steg 7) och
`../domen/domare/kortet-mot-dockan.ts` känner bara livebordets kamera.

För en ny sammanhängande film med flera spelargivar går handen direkt hem från sista kortplatsen när samlingen har den vägen. För Viktor P4 och P6 börjar hemvägen i P6.C1 vid 5,73 s och slutar i A1 vid 6,83 s. Sparade filmer bär sina egna tagningar.

### En hel runda till personfilm

`--runda` tar antalet kort hos dealern och platserna 1–7. I `23000400` får dealern två, plats 1 tre och plats 5 fyra. Ordinära, fullsatta och glesa uppställningar använder samma rörelser och kortlägen som Kartan. `--rundlage` kan också vara `dealer-blackjack` eller `alla-tjocka`.

```text
python -I personen/ny_dealer.py viktor-berg --runda 23000400 --rundplan
live-bj\python\.venv\Scripts\python.exe -I personen/ny_dealer.py viktor-berg --runda 23000400 --kamera plats1 --upplosning 720p --prov viktor-helrunda-20261201 --rundankare domen/prov/viktor-egna-kort-20261201/original/a1-plats1.png
```

`--rundplan` visar exakt vilka bildrutor som delas. En beställning rymmer 3–30 sekunder. Filmen kan delas i vila (A1, A1V eller A1S) eller vid skon (A2.3) när dealerns första kort ligger på filten och händerna är tomma. Verktyget spelar hela rundan i en tagning, två gånger: i rörelsens 30 bilder/s, som planens rutor och personbilderna tas ur, och i filmmodellens 24 (sändfilmen), som referensfilmerna skärs ur (`rundfilm.json` `referensRutor`). Kortregeln i tagningen (kortlagret) gäller inte rundan än: dess kort ligger kvar på bordet, som planens kortlägen säger. Delarna delar skarvrutan och samma bordsläge. Endast sista stillbilden förlängs till närmaste hela sekund. Om avståndet till nästa filmankare är för långt visas båda tidskoderna.

Med `--prov` hamnar original och `rundfilm.json` under provets `original/`. Utan `--rundankare` får man tagning, tider och referensfilmer. För betald personfilm behövs en framställd bild av personen i de ställningar som filmplanen använder, från rätt kamera vid tomt bord. Lägg till exempel till `--rundankare A1V=<fil>` för spelarvilan. En lång öppningsgiv kan också klippas när händerna är tillbaka vid skon efter dealerns första kort. Då används `--rundankare A2.3=<fil>`. Editorn ritar kort och den genomskinliga slasklådan i hela referensfilmen. Den tar dessutom en bild med lådan dold. På så sätt överförs lådan med botten och väggar till samtliga personankare. Verktyget överför bara bordets förändrade bildpunkter som ligger på grönt i personbilden och skriver lokala Kling-anrop och priser. Granska personens hand mot korten på dessa bilder innan beställning. Personbilden som hör till ett saknat filmankare anges i `rundfilm.json`.

Stegen (`--steg 1-7`, och `--steg 0` för sig; `--lage` säger bara vad som finns och vad som saknas):

| Steg | Vad | Var det hamnar |
| --- | --- | --- |
| 0 | standardbilderna ur personens egna foton i `bilder/<person>/kalla/`: tre betalda bildanrop, färdiga men inte lagda (bara med `--steg 0`) | `korningar/<person>/foton/anrop/` och `kostnad.json`; bilderna hamnar i `bilder/<person>/` |
| 1 | måtten ur bilderna | `personer/<person>.json`, arbetet i `korningar/<person>/matt-ur-bilder/` |
| 2 | dockan, grunddockan skalad efter personen (Blender utan fönster, under låset) | `../dockan/bygge/modeller/docka/standarddocka_<docka>.glb` |
| 3 | dockan skriven in i systemet | `../dockan/kropp/persondockor.ts` |
| 4 | grunddockans hela samling på dockan, kontrollen, och kroppsprovet: håller rörelserna för just den här kroppen? Vid en armbåge som hoppar eller en hand som inte når i en rörelse som steg 5–6 filmar i körningen (givens, eller med `--fran-vilan` sekvensens) stannar kommandot före steg 5–6 och säger vad (`--trots-kroppen` går vidare ändå); ett hårt fel i en rörelse som inte filmas sägs och stoppar inte. Steg 6 för sig läser det sparade svaret, och kör provet själv när inget finns | `../dockan/rorelser/lyft-<docka>-*.json`, `samling-<docka>.json`, `korningar/<person>/kropp-prov.json` |
| 5 | givens (eller sekvensens) dockfilm genom livebordets kamera (med `--kamera` en annan plats), och rutorna ur den | `korningar/<person>/dockfilm/` (med `--prov`: `../domen/prov/<provmapp>/original/`) |
| 6 | anropen till Runway, färdiga men inte lagda, med kostnaden | `…/anrop/` och `anrop/kostnad.json` |
| 7 | efterarbetet när klippen ligger (med `--ankarklipp`) | `…/efter/` |

En person, ett prov och en omgång heter som repots andra register: små bokstäver, siffror och bindestreck
(`camila-herrera`). Det verktygen skriver ligger på verklig plats i sin egen mapp (`personer/`, `korningar/<person>/`,
`../domen/prov/<provmapp>/`): en länk eller junction ut ur mappen, eller en personfil med två namn på disken, stannar
innan något skrivs. En annan persons fil som inte går att läsa stoppar prövningen av dockans namn, och en rad i
`../dockan/kropp/persondockor.ts` som inte går att läsa stoppar steg 3, som skriver registret under samma skrivlås som
lagret (`../lagret/write-lock.ts`). Steg 2 tar låset för grafikkortet som `../studion/verktyg/se-sidor.ts` och
`../dockan/verktyg/titta.ts` tar: ett för alla arbetskopior, i huvudkopians `slask/studion/`, hållet med puls medan
Blender arbetar.

Steg 5–7 står kvar i samma skript som steg 1–4 och anropar `../filmen/`: priserna tas ur pristabellen
`../filmen/fullmakt.json`, anropen läggs med `node filmen/runway-api.ts place` av den som får betala, och efterarbetet
är `../filmen/efterarbete/lagg-pa-bord.ts`. Hela gången står i skillen `ny-dealer` och i skriptets huvud, mätningens
fel i `matt-ur-bilder/personmatt.py`.

## Vilken Python

- `ny_dealer.py` och `matt_ur_bilder.py` körs med mätningens miljö, `live-bj/python/.venv` (MediaPipe och OpenCV;
  `../live-bj/python/README.md` säger hur den sätts upp). Steg 6 jämför dockans rutor med OpenCV ur den miljön, så
  kontrollen före push lånar in den i sin rena kopia; `--lage`, `nyckelbilder.py` och `skydd.py` behöver bara
  standardbiblioteket.
- `sam_bild.py` körs av `matt_ur_bilder.py` i SAM 3D Body:s egen miljö, som ligger utanför repot (mappen
  `sam-3d-body` bredvid `casino`, uppsatt som `../live-bj/README.md` säger under "Djup ur SAM 3D Body").
- Steg 2 kör Blender med `../dockan/bygge/bygg_docka.py`; steg 3–7 kör Node, FFmpeg och dockans verktyg.

Mappen har ingen egen miljö och ingen nyckel.
