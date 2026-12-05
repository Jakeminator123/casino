"""En ny dealer ur bilder av en person, en rad (Jakob 2026-11-27: "ett generiskt sätt att få en pipeline för en helt och
hållet ny dealer, som till allra största del är ett resultat av alla de rörelsesekvenser som vi nu har tagit in").
Gratis och här på datorn; inga betalda anrop. De betalda stegen skrivs som färdiga anrop med sin kostnad, och läggs av
den som får betala (filmen/runway-api.ts place).

    python personen/ny_dealer.py <person> [--namn <docka>] [--utseende "<text på engelska>"]
                        [--plats 4] [--prov <provmapp>] [--omgang <v2>] [--aleph] [--ankarklipp [--rygg rod] [--om-klipp 1] [--efter-prov]
                        [--fran-vilan] [--fart 0.5] [--en-film [--plats 4,6] | --bara-ankarbilder] [--upplosning 720p] [--kamera plats1]
                        [--till-biblioteket [A1,A2M]]] [--utan-liv]
                        [--kalla frasse] [--trots-kroppen] [--steg 1-7] [--lage]
    python personen/ny_dealer.py <person> --steg 0 --utseende "a man" [--bara-ansiktet] [--klader "<överdel; byxor; skor>"] [--drag "<hår och skägg>"]

<person> är mappen i personen/bilder/ med bilderna (1-portratt, 2-helfigur, 3-halvfigur). Stegen, i ordning:
  0 bilder   bara när det sägs (--steg 0), för en person som inte har standardbilderna än: de tre bilderna gjorda ur
             personens egna foton i personen/bilder/<person>/kalla/ (JPEG, PNG eller WebP, hur dåliga som helst), som tre
             betalda bildanrop, färdiga men inte lagda (GPT Image 2.6 Sunburst, stående 1440:1920, JPEG): porträttet ur
             fotona, helfiguren ur porträttet och fotona, halvfiguren ur porträttet och helfiguren, sparade där steg 1 läser
             dem. Anropen och kostnaden ligger i personen/korningar/<person>/foton/anrop/. Ett foto under 640 bildpunkter
             skickas förstorat (en vanlig omskalning bredvid anropen; källfotot rörs aldrig), och texten säger vilka foton
             som är svartvita och små. --utseende säger om fotona visar en man eller en kvinna. --bara-ansiktet: fotona visar
             inte kroppen, så den och händerna är bildmodellens gissning (en vanlig vuxen kropp); helfiguren får då bara
             porträttet och det största fotot, och --lage och kostnad.json säger att kroppen inte är mätt ur ett foto.
             Stegen 1-6 körs när de tre bilderna är lagda, hämtade och sedda
  1 matt     personens mått ur bilderna: SAM 3D Body och MediaPipe (personen/matt-ur-bilder/matt_ur_bilder.py) ->
             personen/personer/<person>.json, och en ritning av mätningen över bilderna
  2 docka    dockan efter måtten, grunddockan skalad efter personen: Blender utan fönster, dockan/bygge/bygg_docka.py --kon <docka>
             -> dockan/bygge/modeller/docka/standarddocka_<docka>.glb, under låset för grafikkortet som studion/verktyg/se-sidor.ts
             och titta.ts tar (ett för alla arbetskopior, i huvudkopians slask/studion/gpu-och-headless.lock; personen/skydd.py):
             varje rad Blender skriver ger låset sin puls, och tar en annan körning över det stängs Blender och steget stannar
  3 system   dockan mätt på sin egen modell (dockan/verktyg/docka-matt.ts --fil) och skriven i
             dockan/kropp/persondockor.ts: då är den med i LIVE_DOLLS, i editorn och i verktygen
  4 rorelser grunddockans hela samling på dockan (dockan/verktyg/lyft-till-docka.ts --docka <docka>: varje rörelse ur
             filmen från båda dealrarna, och samling-<docka>.json med förvalen), kontrollen (dockan/verktyg/lyft-kolla.ts)
             och kroppsprovet (dockan/verktyg/kropp-prov.ts --docka <docka>): håller rörelserna för just den här kroppen?
             Det säger i klartext vad dockan inte klarar. Vid de hårda felen (en armbåge som hoppar, en hand som inte når)
             i en rörelse som steg 5-6 filmar i körningen (givens, eller med --fran-vilan sekvensens) stannar kommandot
             före steg 5-6, så att inget betalt beställs efter en dockfilm med ett sådant fel; --trots-kroppen går vidare
             ändå. Ett hårt fel i en rörelse som inte filmas sägs och stoppar inte. Svaret sparas i
             personen/korningar/<person>/kropp-prov.json; steg 6 för sig läser det, och kör provet själv när inget svar
             finns sparat
  5 film     dockans giv till plats --plats (förval 4, mittplatsen; plats 1 närmast skon; samlingens förval där) genom livebordets kamera
             (med --ankarklipp --kamera en annan plats kamera) i nyckelutseendet,
             filmad med editorn (dockan/verktyg/titta.ts), och rutorna ur den: första och sista, och emellan
             rutorna vid rörelsens egna händelser (rutorna nedan), med en text per ruta om vad dockan gör och var kortet är,
             ur rörelsens egna tal
  6 anrop    de betalda anropen, färdiga men inte lagda: stillbilderna (GPT Image 2.6 Sunburst genom Runway, personens
             bilder som förlaga och dockans rutor som ställning; efter att kortet ligger som ändringar av sista bilden) och
             filmen A, Kling 4 med första bild, mellanbilderna och sista bild; med --aleph också B, Aleph 2 över dockfilmen
             med startbilden som styrbild; med vad var och en kostar
--ankarklipp gör given som tre klipp mellan rörelseschemats ankare i stället (avsnittet "5-7 ankarklipp" nedan):
  5          givens dockfilm, en tagning som filmas två gånger: i rörelsens 30 bilder/s (dockfilmen, ur vilken de fyra
             ankarrutorna tas: A2.3, A2M, A3PnC1, A2.3 med kortet) och i filmmodellens 24 (sändfilmen, -nyckel-24.mp4;
             standarden/README.md, Bildtakt, filmen: i 30 följde Kling 4 dockan ruta för ruta, och vart fjärde steg blev dubbelt
             så långt), och dockans film av varje steg ur sändfilmen som referensfilm, fylld till 3 s med stillhet i ankarna.
             Tagningen är beställningens (Jakob 2026-12-03): korten är ett lager (titta.ts --adress kortlager=1), så att ett kort
             finns i filmen från att det delas ut tills handen har nått nästa ankare och sedan inte, och inget kort behöver
             tvättas bort ur filmen efteråt; slasklådan står där, tom, som i ankarbilderna i personens bibliotek; och de små
             rörelserna (andning, huvud, hand, kropp, blinkningar) är med, med ett fast frö (LIV), som i tagningen bakom
             film 16: de är noll i ankarrutorna, och --utan-liv stänger av dem
  6          ankarbilderna, först ur personens bibliotek för kameran (filmen/bibliotek/<person>/<kamera>.json och mappen
             bredvid), och anrop bara för de som saknas där, och tre anrop till Kling 4 med ankarbilderna som första och sista
             bild och stegets referensfilm, med kostnaden och vilka rutor av varje levererat klipp som är steget
  7 efter    när klippen ligger där deras anrop säger (ut/klipp-<nr>-<kännetecken>.mp4): stegen ut ur stillheten, där klippet gör rörelsen (det mäts hur mycket
             senare än dockan), hela given ihopsatt av klippens egna rutor i klippens bildtakt (inga upprepade), och dealern
             på vårt bord med vår sko och vårt kort
             (--efter-prov: referensfilmerna i klippens ställe, för att pröva efterarbetet utan något betalt)
--rygg rod (med --ankarklipp) ger kortet dess riktiga röda rygg med vit kant i dockans film och i ankarbilderna, så att
filmmodellen ritar ryggen själv, också i farten; efterarbetet ritar då bara framsidan (lagg-pa-bord.ts --rygg-ur-filmen).
Förvalet spar är spårkortets gula rygg, som efterarbetet byter mot vår: det gick inte rent där hand och kort är utsmetade
av farten (dömt fyra gånger 2026-11-27).
--om-klipp 1 (med --ankarklipp --steg 6) skriver bara en ny tagning av de klippen (klipp-<nr>-t<n>.json, med eget namn i
liggaren och egen fil), när ett levererat klipp inte håller; ankarbilderna och de andra klippen rörs inte, och steg 7 tar
den senaste tagningen av varje klipp. Klippens text säger bara det som syns i klippet: en beskrivning av kortets framsida
i ett klipp där bara ryggen syns fick Kling 4 att rita ett stort vitt kort på filten.
--fran-vilan (med --ankarklipp) gör hela sekvensen från vilan till vilan i stället för bara given (Jakob 2026-11-29: "från
A1 A2.3 A2M och sedan P4C1 och sedan tillbaka till vila"): dockan filmas i en tagning (titta.ts --sekvens till-skon,p<plats>,hem),
ankarna är fem (A1, A2.3, A2M, A3PnC1 och vilan igen) och klippen fyra. Det sista klippet går från kortet på platsen
hem till vilan över skon: kortet försvinner ur tagningen när handen är tillbaka vid skon, så klippet slutar i vilan på
tom filt, samma ankarbild som vilan i början (A1 igen), och skon är ingen klippgräns, där bilden annars skulle ha kortet
kvar och klippet efter inte. En sammanhängande film med flera spelargivar går direkt från sista kortplatsen hem till A1 när
samlingen har den vägen, och svansen bär då det sista kortet hem (A1 med kortet). A2.3 är grundbilden: A1 är en ändring
av den, med porträttet som tredje bild eftersom ansiktet där syns framifrån.
Ankarbilderna (ankarna nedan) har inga liggande kort, utom det kort som just har landat (A3PnC1), så att de tjänar i
varje sekvens som går genom ankaret (Jakob 2026-12-03), och A3PnC1 är rutan där handen lämnar kortet (samlingens svansar,
som editorn klipper given i). Grundminen i bilderna som gör ansiktet står på ett ställe, GRUNDMIN.
--fart 0.5 (med --ankarklipp) är halv fart: dockan spelar varje steg i den farten (editorns fart per del, titta.ts --fart),
så att referensfilmen har en egen ruta för varje ögonblick och ingen upprepas. Ankarrutorna är samma ställningar som i hel
fart, så ankarbilderna tas ur omgången i hel fart (--omgang nedan). Ett steg som blir längre än 3 s ger en längre
referensfilm och ett lika långt klipp, i hela sekunder, och kostar därefter (pristabellen: per sekund ut plus per sekund in).
--en-film (med --ankarklipp) gör en enda film med alla stadier i stället för klippen (Jakob 2026-11-29: "flera sekvenser
bildas samman så att det upptar kanske 5 sekunder, men innehåller flera stadium"): Kling 4 med hela sändfilmen som
referensfilm (i hela sekunder och minst 3 s, fylld med stillhet i första och sista ankaret när den är kortare) och
ankarbilderna som första bild, mellanbilder och sista bild. Takten är dockans och priset en tredjedel av klippens. Kling 4
håller första och sista bilden hårt men mellanbilderna löst när en referensfilm är med (Camilas film 2026-11-29: handen
3 cm från ankarbilden vid skon), så filmen går att klippa där den börjar och slutar och när kortet ligger, inte vid skon.
Efterarbetet (steg 7) är skrivet för klippen och finns inte för den. I en enda film går handen direkt hem från kortet
när samlingen har den vägen, också efter en enda giv: kortet ligger kvar filmen ut och sista bilden är A1 med kortet.
--plats 4,6 (med --ankarklipp --fran-vilan --en-film) är en film med flera givar, platserna i den ordning korten ges (alla
sju: 1,2,3,4,5,6,7; högst 30 s film): dockan filmas i en tagning (titta.ts --sekvens till-skon,p4,p6,hem), och varje kort
finns i den tills handen är tillbaka vid skon för nästa. Sättet är det som fick Jakobs 5/5 2026-11-30: A1 som första bild,
FÖRSTA givens ankarbilder (A2.3, A2M, A3PnC1) som mellanbilder, hela sändfilmen som referensfilm, och dessutom en sista
bild, eftersom filmen utan sista bild slutade cirka 4 cm från där den började: vilan med det sista kortet när handen går
direkt hem från dess plats (A1 med kortet, en ändring av A1), annars vilan igen. Rörelsen (rorelse.json) bär ett kort per
ruta i card, det som delas ut just då, och korten som redan ligger i sekvens.lagda ({ruta, plats, kort}; efterarbetet ritar
dem som ett lager); sekvens.givar säger varje givs rutor och händelser (sekvensens_rorelse nedan).
--kalla danilo|frasse väljer givens källa: vilken riktig dealers giv dockan spelar till platserna i filmen. Utan ordet
samlingens förval, standardgiven (Danilos, Jakob 2026-11-30); --kalla frasse ger en film med bara Frasses givar (varianten
lyft-<docka>-p<n>-frasse för varje plats i --plats), till exempel --ankarklipp --fran-vilan --en-film --plats 3,4,6 --kalla
frasse --omgang frasse. Vilan (A1) och redo vid skon (A2.3) är gemensamma för källorna, så deras ankarbilder tas ur en
tidigare omgång; handbytet (A2M) är ett per källa och landningen (A3PnC1) källans egen, så de görs nya, och bilderna med
kortet på bordet görs nya där kortet ligger annorlunda. kostnad.json säger vilka (kalla.ankarbilder).
--upplosning 720p (med --ankarklipp) gör filmen och klippen i 720p i stället för 1080p (förvalet), till två tredjedelar av
priset; kostnad.json säger filmens pris i båda när den har flera givar.
--kamera spel|plats1|plats2|plats3|plats5|plats6|plats7 (med --ankarklipp, steg 5-6) väljer kameran dockan filmas genom och
anropen skrivs för: spel är livebordets kamera (förvalet; plats4 är den), de andra en spelares vy från den platsen
(standarden/kameror.ts platsensKamera, titta.ts --kamera plats1). En annan kamera görs i en egen omgång (--omgang plats1):
omgången säger sin kamera (dockans-rutor.json kamera), steg 6 läser den, och en ankarbild tas aldrig ur en omgång genom en
annan kamera. Det som sägs i bildens termer räknas ur den valda kameran (kameran nedan): vilken sida av kortet den ser, var
fingret ligger på kortet i bilden, varifrån dealern syns, om kortet i skons mynning visar ryggen, och vart blicken går i
vilan (dockan ser mot livebordets kamera, alltså förbi en annan plats kamera). Efterarbetet (steg 7) och
domen/domare/kortet-mot-dockan.ts känner bara livebordets kamera och finns inte för en annan.
--bara-ankarbilder (med --ankarklipp) gör en enda film i stället för klippen: Kling 4 med första ankarbilden som första bild,
de mellanliggande som mellanbilder och den sista som sista bild, utan referensfilm, i sekvensens längd i hela sekunder. Takten
är då filmmodellens egen; efterarbetet (steg 7) finns inte för den.
Ankarbilderna med --ankarklipp görs en gång per person och kamera, och tas i den här ordningen: ur personens bibliotek
(filmen/bibliotek/<person>/<kamera>.json, slag ankarbild: samma ankare och bord, samma grundmin, inte Inte bra, och gjord
efter samma ruta av dockan som dockans ruta i ankaret nu, som raden säger i docka; hans Bra först), ur ett tidigare ankare
i samma tagning med samma ruta (vilan igen), ur en tidigare omgång (--omgang nedan), och annars skrivs anropet.
kostnad.json säger var varje bild kom ifrån och vad varje prövad bild i biblioteket fann (bibliotek). En bild ur
biblioteket skalas till 1728 x 972 i omgångens ut/ (k-<id>.png).
--till-biblioteket (med --ankarklipp, efter steg 6) sparar omgångens egna ankarbilder, när anropen är lagda och bilderna
hämtade och sedda, i personens bibliotek: bilden under anropets namn, dockans ruta bredvid (<id>.docka.png) och en rad i
registret (lagret/filmregister.ts sparaAnkarbild). Utan värde alla; med A1,A2M bara de ankarena.
--omgang lägger en ny omgång av filmen, rutorna och anropen i en egen undermapp, bredvid de förra, och tar startbilden
och sista bilden, var för sig, ur den senaste förra omgången när dockans första eller sista ruta är densamma där (kostnad.json
säger vad jämförelsen fann). Med --ankarklipp tas en ankarbild som inte finns i biblioteket ur en tidigare omgång där dockans
ruta för samma ankare är densamma, också när bilden där är beställd men inte gjord än: kostnad.json säger då vilket anrop i
den omgången som ska läggas först. En ruta där kortet i handen står med kanten mot kameran tas inte: den flyttas till den
närmaste där kortets yta syns (rutorna).
Utan --steg körs alla; --steg 3-6 börjar om efter dockan, --steg 5 filmar om. SAM 3D Body läser en bild om när dess svar i
personen/korningar/<person>/matt-ur-bilder/ saknas, är läst ur en bild med ett annat innehåll (ett nytt foto under samma namn)
eller med en äldre version av läsningen (personmatt.py SAM_VERSION). --lage säger bara vad som finns och vad som saknas.
--prov lägger filmen, rutorna och anropen i domen/prov/<provmapp>/original/ i stället för
personen/korningar/<person>/dockfilm/, så att de visas för Jakob som ett prov.
Varje anrop slutar sitt namn med sitt kännetecken (kannetecknat: body och innehållet i filerna det skickar), så att två
olika anrop aldrig får samma namn i liggaren, också i samma omgång eller i två prov, och samma anrop alltid samma: ett som
redan är lagt läggs aldrig igen. Klippen och filmen sparas under samma kännetecken (ut/klipp-<nr>-<kännetecken>.mp4,
ut/film-<kännetecken>.mp4), så att två varianter aldrig sparas över varandra; ankarbilderna har en fil per ankare. Ett
anrop som liggaren redan har under sitt namn från före kännetecknet (2026-12-02) behåller det namnet och sin fil.
<person>, --prov och --omgang heter som repots andra register: små bokstäver, siffror och bindestreck (personen/skydd.py
namnet), så att ett namn aldrig blir en väg ut ur sin mapp. Varje mapp kommandot skriver i (personens körning i
personen/korningar/<person>/, provets i domen/prov/<provmapp>/, omgången och personens fil) ska ligga på verklig plats i sin
egen mapp, och en fil som skrivs över får inte ha två namn på disken (skydd.py i_mappen): annars stannar det innan något skrivs.
--utseende är personens utseende i ord för bildmodellen (sparas i personfilen vilket steg som än körs, och står kvar);
utan det säger anropen bara "samma ansikte, hår och kläder som i bilderna". Det säger också vem personen är: börjar det
med "a woman …" skrivs texterna till modellerna om henne, med "a man …" om honom, och utan det skrivs de utan kön
(om_personen nedan). Kläder som har nyckelfärgens gröna går inte att skära
ut: säg då andra kläder i --utseende ("… wearing … instead of the green top in the photos").
Dockan heter efter personens förnamn; två personer med samma förnamn skiljs med --namn. Namnet prövas innan något steg
skriver något: grunddockans, mannens och de riktiga dealrarnas namn är upptagna, liksom varje annan persons docka. Bara de
platser som har en lyft giv i samlingen går att filma (steg 5 säger vilka).
"""
import argparse, json, math, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROT = Path(__file__).resolve().parent              # personen
CASINO = ROT.parent
sys.path[:0] = [str(ROT), str(ROT / 'matt-ur-bilder')]   # (bara standardbiblioteket i båda: går med vilken Python som helst)
# (BARN: det varje program kommandot startar får, stängd indata och inget eget fönster i Windows)
from skydd import (BARN, anropets_kannetecken, filens_sha256, gpu_laset, huvudkopian, i_mappen, namnet, puls, skriv_over, skrivlas,   # noqa: E402
                   slapp, ta_gpu_laset)   # (namnen, platserna, låsen och anropens kännetecken)
from personmatt import las_matt, namnet_upptaget   # noqa: E402  (dockans namn mot de andra dockornas; grundens hand)
BYGGE = CASINO / 'dockan' / 'bygge'                # dockans bygge i Blender (bygg_docka.py) och modellerna det skriver
PY_MP = CASINO / 'live-bj' / 'python' / '.venv' / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
REGISTRET = 'dockan/kropp/persondockor.ts'         # persondockornas register, skrivet under skrivlåset (skydd.py skrivlas)
PERSONDOCKOR = CASINO / REGISTRET
STEG = {0: 'bilder', 1: 'matt', 2: 'docka', 3: 'system', 4: 'rorelser', 5: 'film', 6: 'anrop', 7: 'efter'}
FPS = 30       # rörelsens och dockfilmens bilder per sekund (standarden/README.md, Bildtakt, dockan)
REF_FPS = 24   # referensfilmens, det som skickas till filmmodellen (standarden/README.md, Bildtakt, filmen: Kling 4 ger 24)
# Grundminen i ankarbilderna, på ett ställe (STATUS: väntar på Jakobs val, allvarlig som nu eller vänligare): namnet, som
# personens bibliotek bär på varje ankarbild (filmregistrets min; en rad utan den är allvarlig), och orden till bildmodellen
# i de bilder som gör ansiktet (A2.3 ur personens bilder, och A1). De andra ankarbilderna är ändringar av dem och behåller
# ansiktet. Byts minen här tas ingen bild med den förra minen ur biblioteket: en beställning skriver då nya.
GRUNDMIN = {'namn': 'allvarlig', 'ord': 'a calm, neutral expression'}
# De små rörelserna i dockans tagning (editorns liv: andning, huvud, hand, kropp och blinkningar, dockan/editor/rorelse.ts
# medLiv), med ett fast frö, så att inspelningen i 30 och den i 24 får samma rörelse: samma som tagningen bakom film 16, som
# Jakob godkände (DOMAR 2026-12-01: blinkningar och små rörelser ska finnas, och ankarställningarna vara exakt desamma), och
# filmmodellen tar efter dockans stela ansikte och händer (casino-60, 2026-12-03). Det är editorns förval också; här sägs
# det, så att kedjan inte hänger på det. Lagret är noll i delarnas ändar och i rörelsens ankarrutor; i A3PnC1, som tas där
# handen lämnar kortet, flyttar det huvudets och axelns kant 1–2 bildpunkter (mätt på Viktor 2026-12-03: inga band bredare
# än 7 bildpunkter, samma ställning för jamfor_bilder). --utan-liv stänger av det.
LIV = {'delar': ['andning', 'huvud', 'hand', 'kropp', 'blinkning'], 'fro': 1}
# Priserna (Runways krediter, 0,01 dollar styck) står på ett ställe: pristabellen i filmen/fullmakt.json
# (prices), som filmen/runway-api.ts prövar varje anrop mot innan det läggs. Anropen här prissätts ur samma rader.
PRISFIL = CASINO / 'filmen' / 'fullmakt.json'
BILD = {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high'}   # ankar- och stillbildernas modell
KLING = {'model': 'kling_4', 'ratio': 'auto_1080p'}                                    # klippens
# Standardbilderna (steg 0): stående 3:4 som de befintliga personernas bilder, 1K (Runways api.md: 1440:1920)
STD_BILD = {'model': 'gpt_image_2_6_sunburst', 'ratio': '1440:1920', 'quality': 'high'}
STANDARD = (('portratt', '1-portratt'), ('helfigur', '2-helfigur'), ('halvfigur', '3-halvfigur'))   # sorten och filens namn, i ordningen de görs
BILDFORM = ('.jpg', '.jpeg', '.png', '.webp')   # det mätningen läser (matt_ur_bilder.py) och Runway tar emot (assets/inputs.md)
KALLFOTON_HOGST = 10   # källfoton som skickas med (GPT Image 2.6 tar 16 referensbilder; de färdiga standardbilderna är också med)
TAL = ('no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight')   # antal i ord för modellerna
ANTAL = ('inga', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta')     # och i våra egna texter


def prisraden(kropp):
    """Pristabellens rad för anropets modell, ratio och kvalitet (filmen/fullmakt.json prices; en rad utan ratio eller
    kvalitet gäller alla), den anropets pris räknas ur."""
    rad = next((p for p in json.loads(PRISFIL.read_text(encoding='utf-8'))['prices'] if p['model'] == kropp.get('model')
                and p.get('ratio') in (None, kropp.get('ratio')) and p.get('quality') in (None, kropp.get('quality'))), None)
    if rad is None:
        sys.exit(f'pristabellen ({rel(PRISFIL)}, prices) har inget pris för {kropp.get("model")} {kropp.get("ratio") or ""}: skriv in det där med sin källa')
    return rad


def anropets_pris(kropp, in_s=None):
    """Vad ett anrop med den kroppen kostar som mest ur pristabellen, räknat som filmen/fullmakt.ts
    priceOf: per bild plus per referensbild; per sekund film, och med en film skickad med (referenceVideos, videoUri) per
    sekund ut plus per sekund av det längre av infilm och utfilm; eller per påbörjad sekund av filmen som görs om.
    Avrundat uppåt, och aldrig under radens minsta pris; ett anrop som ber om flera bilder eller filmer (outputCount)
    kostar så många gånger det. Tabellen har listpriset, så Runway kan dra mindre, aldrig mer.
    in_s är längden på filmen som skickas med: ett anrop som skickar en film prissätts aldrig utan den."""
    upp = lambda x: math.ceil(x - 1e-9)
    rad = prisraden(kropp)
    film = bool(kropp.get('referenceVideos')) or 'videoUri' in kropp
    if film and not in_s and ('perStartedInputSecond' in rad or 'withInputFilm' in rad or not kropp.get('duration')):
        sys.exit(f'{kropp.get("model")}: anropet skickar en film, och priset hänger på dess längd: den måste sägas (inputSeconds)')
    if 'perImage' in rad:
        pris = upp(rad['perImage'] + rad.get('perReferenceImage', 0) * len(kropp.get('referenceImages', [])))
    elif 'perCall' in rad:
        pris = upp(rad['perCall'])
    elif 'perStartedInputSecond' in rad:
        pris = upp(rad['perStartedInputSecond'] * upp(in_s))
    else:
        s_ut = kropp.get('duration') or (in_s if film else None)
        if not s_ut:
            sys.exit(f'{kropp.get("model")}: anropet säger inte hur lång filmen blir (duration)')
        med = rad.get('withInputFilm') if film else None
        pris = upp(med['perSecond'] * s_ut + med['perInputSecond'] * max(in_s, s_ut)) if med else upp(rad['perSecond'] * s_ut)
    antal = kropp.get('outputCount', 1)
    if type(antal) is not int or antal < 1:
        sys.exit(f'{kropp.get("model")}: outputCount ska vara ett helt antal, minst 1')
    return max(rad.get('minimum', 0), pris) * antal


def kostnad(vad):
    """Priset på de anrop som alltid har samma form: startbilden (dockans ruta och personens tre bilder), en ändring av en
    bild (bilden och dockans ruta), och film A (Kling 4, 3 s, utan referensfilm)."""
    return {'start': lambda: anropets_pris({**BILD, 'referenceImages': [None] * 4}),
            'andring': lambda: anropets_pris({**BILD, 'referenceImages': [None] * 2}),
            'kling4_3s_1080p': lambda: anropets_pris({**KLING, 'duration': 3})}[vad]()

ap = argparse.ArgumentParser(description='En ny dealer ur bilder av en person (se skriptets huvud).')
ap.add_argument('person')
ap.add_argument('--namn', default=None, help='dockans namn (förval förnamnet ur mappens namn)')
ap.add_argument('--utseende', default=None)
ap.add_argument('--plats', default=None, help='platsen för filmens giv (förval 4, mittplatsen; plats 1 närmast skon, vid dealerns vänster). Med --ankarklipp --fran-vilan --en-film flera platser i den ordning korten ges, till exempel 4,6 eller 1,2,3,4,5,6,7: en film med flera givar')
ap.add_argument('--prov', default=None)
ap.add_argument('--omgang', default=None, help='en ny omgång av filmen och anropen i en egen undermapp (till exempel v2), bredvid den förra')
ap.add_argument('--aleph', action='store_true', help='förbered också film B, Aleph 2 över dockfilmen')
ap.add_argument('--ankarklipp', action='store_true', help='given som tre klipp mellan schemats ankare, med dockans film av varje steg som referensfilm (steg 5-7)')
ap.add_argument('--rygg', choices=['spar', 'rod'], default='spar', help='med --ankarklipp: kortets rygg i dockans film och i ankarbilderna. spar: spårkortets gula, som efterarbetet byter mot vår rygg. rod: kortets riktiga röda med vit kant, som filmmodellen ritar själv; efterarbetet ritar då bara framsidan')
ap.add_argument('--efter-prov', action='store_true', help='steg 7 med referensfilmerna i klippens ställe: efterarbetet prövat utan något betalt')
ap.add_argument('--om-klipp', default=None, help='med --ankarklipp --steg 6: bara en ny tagning av de klippen (till exempel 1 eller 1,3): anropet skrivs som klipp-<nr>-t<n>.json med eget namn i liggaren, och de andra anropen rörs inte; steg 7 tar den senaste tagningen av varje klipp')
ap.add_argument('--fran-vilan', action='store_true', help='med --ankarklipp: hela sekvensen från vilan till vilan i stället för bara given (ur vilan till skon, given, hem till vilan): sex ankarbilder och fem klipp')
ap.add_argument('--fart', type=float, choices=[1, 0.5, 0.25], default=1, help='med --ankarklipp: dockans fart i referensfilmerna. 0.5 är halv fart: dockan spelar varje steg långsamt, med en egen ruta för varje ögonblick; ankarbilderna är desamma som i hel fart')
ap.add_argument('--utan-liv', action='store_true', help='steg 5: dockans tagning utan de små rörelserna (andning, huvud, hand, kropp, blinkningar), som annars är med, med ett fast frö (LIV)')
ap.add_argument('--till-biblioteket', nargs='?', const='alla', default=None, metavar='A1,A2M', help='med --ankarklipp: sparar omgångens hämtade och sedda ankarbilder i personens bibliotek för kameran (filmen/bibliotek/<person>/<kamera>/), med dockans ruta bredvid, så att nästa beställning tar dem därifrån. Utan värde alla som omgången har gjort; annars de ankare som sägs')
ap.add_argument('--bara-ankarbilder', action='store_true', help='med --ankarklipp: en enda film genom ankarbilderna (första bild, mellanbilder, sista bild) utan referensfilm, i stället för klippen')
ap.add_argument('--en-film', action='store_true', help='med --ankarklipp: en enda film med alla stadier i stället för klippen: hela dockfilmen som referensfilm och ankarbilderna som första bild, mellanbilder och sista bild')
ap.add_argument('--kalla', choices=['danilo', 'frasse'], default=None, help='givens källa: den riktiga dealer vars giv dockan spelar till platserna i filmen (förval samlingens standardgiv, Danilos). frasse: bara Frasses givar till de valda platserna; handbytets ankarbild (A2M) är en per källa och görs då ny, kostnad.json säger vilka')
ap.add_argument('--trots-kroppen', action='store_true', help='gå vidare till steg 5-6 också när kroppsprovet (steg 4) fann hårda fel för den här kroppen: en armbåge som hoppar eller en hand som inte når. Felen syns då i dockfilmen och i filmen som görs efter den')
ap.add_argument('--upplosning', choices=['720p', '1080p'], default='1080p', help='med --ankarklipp: filmens och klippens upplösning i Kling 4 (förval 1080p; 720p kostar två tredjedelar, pristabellen i filmen/fullmakt.json)')
ap.add_argument('--kamera', default=None, help='med --ankarklipp: kameran dockan filmas genom och anropen skrivs för (steg 5-6). spel: livebordets kamera (förval; plats4 är den). plats1, plats2, plats3, plats5, plats6, plats7: en spelares vy från den platsen (standarden/kameror.ts). En annan kamera än livebordets görs i en egen omgång (--omgang), och efterarbetet (steg 7) finns inte för den')
ap.add_argument('--bara-ansiktet', action='store_true', help='med --steg 0: källfotona visar bara ansiktet. Kroppen och händerna i standardbilderna är då bildmodellens gissning (en vanlig vuxen kropp i neutral hållning), inte mätta ur ett foto')
ap.add_argument('--klader', default=None, help='med --steg 0: kläderna i standardbilderna, på engelska: överdelen; byxorna; skorna, med semikolon emellan (förval en kolgrå långärmad skjorta, svarta byxor och svarta skor; inget grönt, rött eller turkost, som krockar med nyckelfärgen och kortet)')
ap.add_argument('--drag', default=None, help='med --steg 0: hår och skägg i ord på engelska, när fotona ska förstärkas i texten (till exempel "short hair and full, short beard with its grey at the chin"); utan det säger texten bara samma hår och skägg som i fotona')
ap.add_argument('--steg', default='1-6')
ap.add_argument('--runda', metavar='D1234567', help='hela blackjackrundan med antal kort hos dealern och platserna 1–7. Exempel: 22000000. Bildintervall från denna enda tagning delas i A1, högst 30 s per film')
ap.add_argument('--rundlage', choices=['vanlig', 'dealer-blackjack', 'alla-tjocka'], default='vanlig')
ap.add_argument('--rundplan', action='store_true', help='visa rundans ankare, tider, klipp och antal kort utan att filma')
ap.add_argument('--rundankare', action='append', help='framställd personbild vid tomt bord från samma kamera, fil relativt repot. A1 är förval. Kan upprepas med A1V=<fil> för spelarvilan, A1S=<fil> för insatsvilan eller A2.3=<fil> för händerna vid skon mellan givvarven.')
ap.add_argument('--lage', action='store_true')
a = ap.parse_args()
namnet('personen (mappen i personen/bilder/)', a.person)
namnet('--prov', a.prov)
namnet('--omgang', a.omgang)
if (a.fran_vilan or a.fart != 1 or a.bara_ankarbilder or a.en_film) and not a.ankarklipp:
    sys.exit('--fran-vilan, --fart, --en-film och --bara-ankarbilder hör till --ankarklipp')
PLATS_SAGD = a.plats is not None
if not re.fullmatch(r'[1-7](,[1-7])*', a.plats or '4'):
    sys.exit('--plats tar en plats 1-7, eller flera i den ordning korten ges, till exempel 4,6')
PLATSER = [int(x) for x in (a.plats or '4').split(',')]   # platserna i den ordning korten ges; en plats: en giv, som förut
a.plats = PLATSER[0]                                      # första givens plats: ankarbilderna och deras texter gäller den
if len(PLATSER) > 1 and not (a.fran_vilan and a.en_film):
    sys.exit('--plats med flera platser (4,6) är en enda film med flera givar: den görs med --ankarklipp --fran-vilan --en-film')
if len(set(PLATSER)) != len(PLATSER):
    sys.exit('--plats: varje plats en gång (ett andra kort på samma plats, p4c2 i samlingen, skriver kommandot inte än)')
if a.upplosning != '1080p' and not (a.ankarklipp or a.runda):
    sys.exit('--upplosning hör till --ankarklipp')
KAMEROR = ('spel', 'plats1', 'plats2', 'plats3', 'plats5', 'plats6', 'plats7')   # kamerorna en film görs genom (standarden/kameror.ts): livebordets, och de sex andra platsernas
KAMERA_SAGD = a.kamera is not None
a.kamera = 'spel' if a.kamera in (None, 'plats4') else a.kamera   # (plats 4:s kamera är livebordets egen)
if a.kamera not in KAMEROR:
    sys.exit('--kamera tar spel (livebordets kamera, som också är plats4) eller en annan plats kamera: plats1, plats2, plats3, plats5, plats6 eller plats7')
if a.kamera != 'spel' and not (a.ankarklipp or a.runda):
    sys.exit('--kamera hör till --ankarklipp')
KLING_VAL = {'model': 'kling_4', 'ratio': f'auto_{a.upplosning}'}   # klippens och filmens med --ankarklipp: upplösningen är kommandots
if a.en_film and (a.bara_ankarbilder or a.om_klipp or a.efter_prov):
    sys.exit('--en-film gör en enda film med dockfilmen som referensfilm: --bara-ankarbilder är filmen utan referensfilm, och --om-klipp och --efter-prov gäller klippen')
if a.till_biblioteket and (not a.ankarklipp or not re.fullmatch(r'alla|[A-Za-z0-9.]+(,[A-Za-z0-9.]+)*', a.till_biblioteket)):
    sys.exit('--till-biblioteket hör till --ankarklipp, och tar ankarena med komma emellan (A1,A2.3,A2M,A3P4C1) eller inget: då alla som omgången har gjort')
if a.bara_ankarbilder and (a.fart != 1 or a.om_klipp or a.efter_prov):
    sys.exit('--bara-ankarbilder gör en film utan referensfilm: --fart, --om-klipp och --efter-prov gäller klippen med referensfilm')
SAKTA = round(1 / a.fart)   # dockfilmens rutor per ruta i rörelsen (1 i hel fart, 2 i halv): ankarna ligger då på hela rutor
m = re.fullmatch(r'(\d)(?:-(\d))?', a.steg)
if not m or int(m.group(2) or m.group(1)) > 7:
    sys.exit('--steg tar ett steg eller ett spann, till exempel 3 eller 3-6 (0 är standardbilderna ur källfoton, 7 efterarbetet)')
KOR = set(range(int(m.group(1)), int(m.group(2) or m.group(1)) + 1))
IN = ROT / 'bilder' / a.person
# Det kommandot skriver i, var och en på verklig plats i sin egen mapp (skydd.py i_mappen): personens fil, körningens och
# provets mappar och omgången här, och i stegen anropens och efterarbetets mappar, där förra körningens filer tas bort. En
# länk ut ur mappen, eller en personfil med två namn på disken, stannar innan något skrivs.
PFIL = i_mappen(ROT / 'personer', f'{a.person}.json')
KORNING = i_mappen(ROT / 'korningar', a.person)
korning = lambda *delar: i_mappen(ROT / 'korningar', a.person, *delar)   # en mapp eller fil i personens körning
person = json.loads(PFIL.read_text(encoding='utf-8')) if PFIL.exists() else None
NAMN = a.namn or (person or {}).get('docka', {}).get('namn') or re.split(r'[^a-z0-9]', a.person.lower())[0]
# (namnets form först, som måtten ur bilderna kräver den: varje fil dockan får heter efter namnet, och Grund skulle skriva över
# grunddockans; om namnet redan är taget prövar namnet_ledigt nedan, före allt som skrivs)
if not re.fullmatch(r'[a-z][a-z0-9]*', NAMN):
    sys.exit(f'dockan kan inte heta {NAMN}: namnet tar små bokstäver och siffror och börjar med en bokstav, till exempel anna. Ge det med --namn')
if not IN.is_dir() and not (a.lage or a.runda):   # (--lage läser bara: det säger vad som finns också av en person vars bilder inte ligger här)
    sys.exit(f'personen/bilder/{a.person}/ finns inte: lägg personens bilder där (1-portratt, 2-helfigur, 3-halvfigur), eller hennes egna foton i '
             f'personen/bilder/{a.person}/kalla/ och kör --steg 0')
MODELL = BYGGE / 'modeller' / 'docka' / f'standarddocka_{NAMN}.glb'
DATA = CASINO / 'dockan' / 'rorelser'
SAMLING = DATA / f'samling-{NAMN}.json'   # dockans samling, som steg 4 skriver (lyft-till-docka.ts korSamling)
BAS = i_mappen(CASINO / 'domen' / 'prov', a.prov, 'original') if a.prov else korning('dockfilm')
if a.om_klipp and not re.fullmatch(r'\d(,\d)*', a.om_klipp):
    sys.exit('--om-klipp tar klippens nummer, till exempel 1 eller 1,3')
UT = i_mappen(BAS, a.omgang) if a.omgang else BAS   # (en ny omgång skriver aldrig över en förra: den första ligger i BAS, de andra bredvid)
# Förra omgången: den senaste som finns före den här (den första i BAS, v2, v3 … i undermappar), den som start- och sista
# bilden kan tas ur.
_omg = [BAS, *(d for d in BAS.iterdir() if d.is_dir() and d != UT)] if a.omgang and BAS.is_dir() else []
_omg = [d for d in _omg if (d / 'dockans-rutor.json').exists()]
FORRA = max(_omg, key=lambda d: (d / 'dockans-rutor.json').stat().st_mtime) if _omg else BAS
OMG = f'{a.omgang}-' if a.omgang else ''       # i anropens namn, med anropets kännetecken sist (kannetecknat): liggaren tar ett namn en enda gång
ARB = korning('matt-ur-bilder')
KALLA = IN / 'kalla'                                   # personens egna foton, som steg 0 gör standardbilderna ur
STD = korning('foton')                                 # steg 0: anropen, deras kostnad och de omskalade källfotona
RYGGORD = 'red' if a.rygg == 'rod' else 'yellow'   # kortryggens färg i ord för bildmodellen (steg 5; steg 6 läser omgångens val)
rel = lambda p: os.path.relpath(p, CASINO).replace('\\', '/')   # från repots rot: så räknar också anropens "$file:"
kamerans_ord = lambda k: 'livebordets kamera' if k == 'spel' else f'plats {k[5:]}:s kamera'   # kameran i ord, i texterna om omgången


def omgangens_kamera(mapp):
    """Kameran en omgång är filmad genom, som den själv säger (dockans-rutor.json kamera; utan ordet livebordets, 'spel'),
    eller None där ingen omgång är filmad."""
    f = mapp / 'dockans-rutor.json'
    return json.loads(f.read_text(encoding='utf-8')).get('kamera', 'spel') if f.exists() else None


# En omgång har en kamera: dess dockfilm, rutor och ankarbilder är den kamerans vy. En annan kamera filmas därför i en egen
# omgång, så att den förra kamerans bilder (gjorda och betalda) aldrig står kvar som den nyas.
if 5 in KOR and not a.lage and omgangens_kamera(UT) not in (None, a.kamera):
    sys.exit(f'steg 5: omgången i {rel(UT)} är filmad genom {kamerans_ord(omgangens_kamera(UT))}, inte genom {kamerans_ord(a.kamera)}: '
             'en annan kamera filmas i en egen omgång (--omgang <namn>), så att den förra kamerans dockfilm och ankarbilder står kvar')


def kor(cmd, cwd=CASINO, fanga=False):
    print('>', ' '.join(str(c) for c in cmd), flush=True)
    r = subprocess.run([str(c) for c in cmd], cwd=cwd, text=True, encoding='utf-8', errors='replace',
                       stdout=subprocess.PIPE if fanga else None, stderr=subprocess.STDOUT if fanga else None, **BARN)
    if fanga:
        print(r.stdout[-4000:], flush=True)
    return r


def blender():
    for p in filter(None, [os.environ.get('BLENDER_EXE'), shutil.which('blender')]):
        if Path(p).is_file():
            return p
    base = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'Blender Foundation'
    val = sorted(base.glob('Blender */blender.exe'), reverse=True)
    if val:
        return str(val[0])
    sys.exit('Hittar inte Blender: lägg den i PATH eller ange BLENDER_EXE')


def kor_med_puls(cmd, pulsen):
    """Som kor, för ett program som arbetar länge under låset för grafikkortet: varje rad det skriver är ett steg framåt och
    ger låset sin puls (pulsen). En timer ger den aldrig, eftersom en timer går vidare i en process som hänger. Säger pulsen
    nej har en annan körning tagit över låset: programmet stängs och None ges tillbaka. Annars programmets exitkod."""
    print('>', ' '.join(str(c) for c in cmd), flush=True)
    p = subprocess.Popen([str(c) for c in cmd], cwd=CASINO, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                         text=True, encoding='utf-8', errors='replace', **BARN)
    with p:
        for rad in p.stdout:
            print(rad, end='', flush=True)
            if not pulsen():
                p.kill()
                return None
        return p.wait()


# Orden om personen i texterna till modellerna. Texterna nedan är skrivna om en man; för en kvinna
# byts orden, och när ingen har sagt vem bilderna visar skrivs de utan kön. Vem det är läses ur --utseende ("a woman …",
# "a man …"), som står kvar i personfilen. Bilderna säger resten; texten ska bara inte säga emot dem.
_ORD = {'kvinna': {'man': 'woman', 'he': 'she', 'him': 'her', 'his': 'her', 'himself': 'herself'},
        'okand': {'man': 'person', 'he': 'the dealer', 'him': 'the dealer', 'his': "the dealer's", 'himself': 'the dealer'}}


def vem(utseende):
    """Vem texterna skrivs om: 'man', 'kvinna' eller 'okand', ur personens utseende i ord."""
    m_ = re.search(r'\b(woman|man)\b', utseende or '', re.I)
    return 'okand' if not m_ else 'kvinna' if m_.group(1).lower() == 'woman' else 'man'


def om_personen(text, utseende):
    """En text till en modell, med orden om personen bytta efter vem bilderna visar (_ORD)."""
    ord_ = _ORD.get(vem(utseende))
    if not ord_:
        return text

    def byt(m_):
        w = ord_[m_.group(0).lower()]
        return w[0].upper() + w[1:] if m_.group(0)[0].isupper() else w
    return re.sub(r'\b(man|he|him|his|himself)\b', byt, text, flags=re.I)


def gjord_av_anrop(sokvag):
    """Om en fil ett anrop skickar görs av ett annat betalt anrop: en bild i en omgångs ut/ (en ankarbild, start-, sista-
    och mellanbilderna, och deras skalade k-bilder). Den räknas i anropets kännetecken bara med sin sökväg (kannetecknat)."""
    p = CASINO / sokvag
    return p.parent.name == 'ut' and p.is_relative_to(BAS)


_LIGGAREN = {}   # liggarens anrop efter namn, läst en gång (lagt_utan_kannetecken)


def lagt_utan_kannetecken(namn, body, gors):
    """Om anropet redan står i liggaren (filmen/runway-api.ts, huvudkopians .runtime/runway-api/ledger.json) under namnet
    utan kännetecken, som anropen hette före 2026-12-02: samma body, och samma innehåll i filerna det skickade som finns här
    nu (utom de ett annat betalt anrop gör, gors). Det behåller då det namnet, så att liggaren vägrar det en gång till som
    förut, i stället för att ett nytt namn låter det läggas igen. En liggare som saknas eller inte går att läsa har inga."""
    if 'anrop' not in _LIGGAREN:
        try:
            ordrar = json.loads((huvudkopian(CASINO) / '.runtime' / 'runway-api' / 'ledger.json').read_text(encoding='utf-8-sig')).get('orders', [])
            _LIGGAREN['anrop'] = {o['name']: o for o in ordrar if isinstance(o, dict) and isinstance(o.get('name'), str)}
        except (OSError, ValueError, AttributeError):
            _LIGGAREN['anrop'] = {}
    o = _LIGGAREN['anrop'].get(namn)
    if not o or o.get('body') != body:
        return False
    filer = o.get('files') if isinstance(o.get('files'), dict) else {}
    return all(gors(f) or not (CASINO / f).is_file() or filens_sha256(CASINO / f) == (x or {}).get('sha256') for f, x in filer.items())


def kannetecknat(kropp, utseende, gors=gjord_av_anrop):
    """Anropets text med orden om personen efter vem det är (om_personen), och anropets kännetecken sist i namnet (skydd.py
    anropets_kannetecken: body och innehållet i filerna det skickar, utom de som ett annat betalt anrop gör, gors). Två
    olika anrop får då aldrig samma namn i liggaren, också i samma omgång (en film i 720p och en i 1080p) eller i två prov
    utan --omgang, och samma anrop alltid samma, så att ett som redan är lagt aldrig läggs igen. Ger kännetecknet; ett namn
    som redan slutar med det får det inte en gång till. Ett anrop som redan är lagt under namnet utan kännetecken behåller
    det (lagt_utan_kannetecken), och ger None: dess fil heter då också som förut."""
    kropp['body']['promptText'] = om_personen(kropp['body']['promptText'], utseende)
    if lagt_utan_kannetecken(kropp['name'], kropp['body'], gors):
        return None
    kt = anropets_kannetecken(kropp['body'], CASINO, gors)
    if not kropp['name'].endswith(f'-{kt}'):
        kropp['name'] = f'{kropp["name"]}-{kt}'
    return kt


def skriv_anrop(fil, kropp, utseende, gors=gjord_av_anrop):
    """Skriver ett färdigt anrop, med textens ord om personen efter vem det är och kännetecknet sist i namnet (kannetecknat).
    Ett anrop som säger mindre än pristabellen, eller som skickar en film utan att säga dess längd (inputSeconds), skrivs
    inte: filmen/runway-api.ts skulle vägra det."""
    kannetecknat(kropp, utseende, gors)
    priset = anropets_pris(kropp['body'], kropp.get('inputSeconds'))
    if kropp['expectCredits'] < priset:
        sys.exit(f'{fil.name}: anropet säger {kropp["expectCredits"]} krediter, men pristabellen ({rel(PRISFIL)}) säger {priset}')
    fil.write_text(json.dumps(kropp, ensure_ascii=False, indent=2), encoding='utf-8')


# ------------------------------------------------------------------------------------------------ 0 bilder

# Standardbilderna ur personens egna foton (Jakob 2026-11-30: "några skitkort som görs om med AI till exakt sådana foton
# som i dag finns för våra personer"). De befintliga personernas tre bilder är stående 3:4 (864 x 1152), mot en slät
# ljusgrå bakgrund i mjukt, jämnt ljus: ett porträtt rakt framifrån, en helfigur rakt framifrån med armarna hängande och
# båda händerna synliga, och en halvfigur med kroppen lite vriden och händerna i bild, i samma enfärgade långärmade skjorta
# och mörka byxor. Mätningen (matt-ur-bilder/matt_ur_bilder.py) behöver just det: i porträttet ansiktet rakt framifrån med
# båda irisarna synliga (irisen är ansiktets skala), i helfiguren hela kroppen från hjässan till sulorna, stående rak
# (längden och bålen ur SAM 3D Body), och i helfiguren och halvfiguren händerna öppna och synliga (handens punkter och
# mått). Ett foto som bara visar ansiktet säger inget om kroppen: den är då bildmodellens gissning.
# Sättet är det som gick första gången det prövades, för hand (2026-11-30, tre foton av en man: ett svartvitt i halvprofil
# och två på cirka 130 bildpunkter): porträttet ur källfotona, helfiguren ur porträttet och ett källfoto, halvfiguren ur
# porträttet och helfiguren, så att ansiktet, ljuset och kläderna är desamma i alla tre; de små fotona förstorade.
KALLA_MINST = 640    # bildpunkter på kortaste sidan: Runway avråder från referensbilder under 640 x 640 och över 4K, och
KALLA_STORST = 3840  # skalar annars själv om dem (assets/inputs.md "Image references", läst 2026-11-30); format JPEG, PNG, WebP
# Kläderna i standardbilderna: överdelen; byxorna; skorna (--klader). Inget grönt, rött eller turkost: de krockar med
# nyckelfärgen, kortets rygg och kortets ram.
KLADER = 'a plain charcoal grey long-sleeved shirt with a collar, buttoned, with the sleeves down to the wrists; plain black trousers; plain black shoes'
ORDNING = ('first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth')


BILDORD = {'portratt': 'porträttet', 'helfigur': 'helfiguren', 'halvfigur': 'halvfiguren'}


def standardbilden(sort):
    """Personens standardbild av en sort (portratt, helfigur, halvfigur) där steg 1 läser den, eller None: den sista i
    namnordning av bilderna (JPEG, PNG, WebP) i personens mapp med sorten i namnet, som matt_ur_bilder.py och studions sida
    Avatarer (personen/personer.ts picturesOf) väljer den. Är den en länk som inte leder till någon fil, eller ingen fil,
    stannar kommandot: den togs förr för en bild som saknas, och en ny bild sparades genom länken dit den pekar."""
    namn = sorted((f for f in IN.iterdir() if sort in f.stem.lower() and f.suffix.lower() in BILDFORM), reverse=True) if IN.is_dir() else []
    if namn and not namn[0].is_file():
        sys.exit(f'{rel(namn[0])} är {"en länk som inte leder till någon fil" if os.path.islink(namn[0]) else "ingen fil"}: ta bort den, eller lägg {BILDORD[sort]} där')
    return namn[0] if namn else None


def bilden(sort):
    """Personens standardbild av en sort till ett anrop: den mätningen läste (standardbilden). Saknas den stannar steget och
    säger vilken; en annan fil med sorten i namnet (en anteckning, en äldre bild) skickas aldrig i dess ställe."""
    f = standardbilden(sort)
    if not f:
        sys.exit(f'steg 6: {BILDORD[sort]} ({dict(STANDARD)[sort]}) finns inte i personen/bilder/{a.person}/ som JPEG, PNG eller WebP: lägg den där, '
                 'den som steg 1 mätte')
    return f


def kallfotona():
    """Personens egna foton i kalla/, i namnordning: de som går att skicka (JPEG, PNG, WebP), de andra filerna där, och det där
    som inte är någon fil (en länk som inte leder till någon fil, en mapp), som sägs i stället för att gå förbi tyst."""
    alla = sorted(KALLA.iterdir()) if KALLA.is_dir() else []
    filer = [f for f in alla if f.is_file()]
    return [f for f in filer if f.suffix.lower() in BILDFORM], [f for f in filer if f.suffix.lower() not in BILDFORM], [f for f in alla if not f.is_file()]


def inte_fil(f):
    """Varför det i kalla/ som inte är någon fil inte skickas, i ord."""
    return 'en länk som inte leder till någon fil' if os.path.islink(f) else 'en mapp: det som ligger i den skickas inte'


def fotots_matt(f):
    """Ett fotos bredd och höjd i bildpunkter, och om det är svartvitt (färgerna skiljer nästan inget i någon bildpunkt)."""
    try:
        w, h = (int(x) for x in subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', str(f)],
                                               capture_output=True, text=True, check=True, **BARN).stdout.strip().split(',')[:2])
        ra = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-frames:v', '1', '-vf', 'scale=32:32:flags=area,format=rgb24', '-f', 'rawvideo', '-'],
                            capture_output=True, check=True, **BARN).stdout
    except (subprocess.CalledProcessError, ValueError):
        sys.exit(f'steg 0: {rel(f)} går inte att läsa som en bild')
    farg = sum(max(ra[i:i + 3]) - min(ra[i:i + 3]) for i in range(0, len(ra) - 2, 3)) / max(1, len(ra) // 3)
    return w, h, farg < 6


def som_skickas(f, nr, w, h):
    """Fotot som det skickas till bildmodellen, och dess nya mått om det skalas om. Ett foto vars kortaste sida är under
    KALLA_MINST förstoras dit, och ett vars längsta är över KALLA_STORST förminskas dit: en vanlig omskalning (Lanczos)
    sparad i körningens mapp (personen/korningar/<person>/foton/), aldrig över källfotot. Förstoringen lägger inget till i
    bilden, men ett litet foto ur en annan vinkel eller i färg ger bildmodellen det de andra fotona saknar, så det skickas
    hellre förstorat än lämnas utanför (två foton på cirka 130 bildpunkter, förstorade fem gånger, gick igenom 2026-11-30)."""
    k = KALLA_MINST / min(w, h) if min(w, h) < KALLA_MINST else KALLA_STORST / max(w, h) if max(w, h) > KALLA_STORST else 1
    if k == 1:
        return f, None
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    ut = STD / (f'kalla-{nr}-forstorad.png' if k > 1 else f'kalla-{nr}-forminskad.jpg')
    ut.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-frames:v', '1', '-vf', f'scale={nw}:{nh}:flags=lanczos', *(['-q:v', '2'] if k < 1 else []), str(ut)],
                   check=True, **BARN)
    return ut, [nw, nh]


def vilka(nr):
    """Bilderna med de numren (från 0) i ord: "the second and third"."""
    ord_ = [ORDNING[i] for i in nr]
    return f'the {ord_[0]}' if len(ord_) == 1 else f'the {", ".join(ord_[:-1])} and {ord_[-1]}'


def steg_bilder():
    """De tre standardbilderna ur personens egna foton (personen/bilder/<person>/kalla/), som tre betalda bildanrop, färdiga
    men inte lagda: porträttet ur fotona; helfiguren ur porträttet och källfotona (med --bara-ansiktet bara det största
    källfotot, eftersom inget av dem visar kroppen); halvfiguren ur porträttet och helfiguren. Så blir ansiktet, ljuset och
    kläderna desamma i alla tre. Varje bild sparas där steg 1 läser den (personen/bilder/<person>/1-portratt.jpg …). En
    standardbild som redan finns görs inte om. Ingenting läggs här."""
    foton, andra, trasiga = kallfotona()
    if not foton:
        sys.exit(f'steg 0: inga foton i {rel(KALLA)}/ (JPEG, PNG eller WebP): lägg personens egna foton där'
                 + (f'; {", ".join(x.name for x in andra)} går inte att skicka (gör om dem till JPEG eller PNG)' if andra else '')
                 + ''.join(f'; {x.name} är {inte_fil(x)}' for x in trasiga))
    utseende = (person or {}).get('utseende') if a.utseende is None else a.utseende
    if vem(utseende) == 'okand':
        sys.exit('steg 0: säg vem fotona visar med --utseende "a man" eller --utseende "a woman": texten till bildmodellen skrivs om honom eller henne')
    klader = [x.strip() for x in (a.klader or KLADER).split(';')]
    if len(klader) != 3 or not all(klader):
        sys.exit(f'--klader tar överdelen, byxorna och skorna på engelska, med semikolon emellan (förval: "{KLADER}")')
    topp, byxor, skor = klader
    utanfor = [f'{x.name}: formatet går inte att skicka (JPEG, PNG eller WebP går)' for x in andra]
    utanfor += [f'{x.name}: {inte_fil(x)}' for x in trasiga]
    utanfor += [f'{x.name}: fler än {KALLFOTON_HOGST} källfoton, de första i namnordning skickas' for x in foton[KALLFOTON_HOGST:]]
    foton = foton[:KALLFOTON_HOGST]
    A = i_mappen(STD, 'anrop')   # (på verklig plats i körningen: förra körningens anrop tas bort här)
    A.mkdir(parents=True, exist_ok=True)
    for f in [*A.glob('*.json'), *STD.glob('kalla-*-for*')]:   # (en omkörning: inget från förra körningen står kvar, också när den stannar nedan)
        f.unlink()
    finns = {sort: standardbilden(sort) for sort, _ in STANDARD}
    if all(finns.values()):
        print(f'standardbilderna finns redan ({", ".join(rel(f) for f in finns.values())}): inget anrop skrivs. Ta bort en bild för att göra om den.', flush=True)
        return
    kalla = []
    for nr, f in enumerate(foton, 1):
        w, h, svartvitt = fotots_matt(f)
        skickas, nytt = som_skickas(f, nr, w, h)
        kalla.append({'fil': rel(f), 'bredd': w, 'hojd': h, 'svartvitt': svartvitt, 'skickas': rel(skickas), **({'omskalat_till': nytt} if nytt else {})})
    n = len(kalla)
    sv = [i for i, x in enumerate(kalla) if x['svartvitt']]
    sma = [i for i, x in enumerate(kalla) if min(x['bredd'], x['hojd']) < KALLA_MINST / 2]   # (så små att förstoringen syns som oskärpa)
    ar = lambda nr: 'is' if len(nr) == 1 else 'are'
    # Vad fotona är, som anropet som gick sade det: samma man ur olika vinklar och i olika ljus, vilka som är svartvita och
    # vilka som är små, och att den nya bilden är i färg.
    fotona = ('The reference image is a photo of a man.' if n == 1 else
              f'The {TAL[n] if n < len(TAL) else n} reference images are photos of the same man, from different angles and in different light.')
    if len(sv) == n:
        fotona += (' It is' if n == 1 else ' They are all') + ' black and white: give him a natural skin tone, hair colour and eye colour that fit his face.'
    elif sv:
        fotona += f' {vilka(sv).capitalize()} {ar(sv)} black and white: take the shape of his face from {"it" if len(sv) == 1 else "them"}, not the lack of colour.'
    if sma:
        farg = [i for i in sma if i not in sv]
        fotona += (f' {vilka(sma).capitalize()} {ar(sma)} {"a small, soft photo" if len(sma) == 1 else "small, soft photos"}, enlarged here'
                   + (f'; {"it shows" if len(sma) == 1 else "they show"} his skin tone and hair colour' if farg == sma and sv else '') + ': never copy the blur.')
    drag = f'the same hairline, and the same {a.drag}' if a.drag else 'the same hairline and hair, and the same beard, stubble or clean shave'
    samma = f'He is the same man as in the reference photos: the same face, the same eyes, nose and mouth, {drag}; the same age.'
    studion = ('A plain, seamless light grey studio background and soft, even studio light from the front with no hard shadows. Natural colour and natural skin tone. '
               'A sharp, realistic photograph, taken with a normal lens. No text, no watermark, no frame, nothing else in the picture.')
    skjortan = f'He wears {topp}'
    # Helfigurens referenser: porträttet, och källfotona för kroppen; visar de bara ansiktet räcker det största av dem.
    storst = max(range(n), key=lambda i: kalla[i]['bredd'] * kalla[i]['hojd'])
    med = [storst] if a.bara_ansiktet else list(range(n))
    kroppen = ('He has an ordinary adult build that fits his face, with natural proportions and normal-sized hands.' if a.bara_ansiktet else
               'His build, shoulders and proportions are as the reference photos show them, with normal-sized hands.')
    fil = lambda sort: finns[sort] or IN / f'{dict(STANDARD)[sort]}.jpg'   # där steg 1 läser den: den som finns, annars den som anropet gör
    foto = lambda i: {'uri': f'$file:{kalla[i]["skickas"]}', 'tag': f'photo{i + 1}'}
    portratt, helfigur = {'uri': f'$file:{rel(fil("portratt"))}', 'tag': 'portrait'}, {'uri': f'$file:{rel(fil("helfigur"))}', 'tag': 'full'}
    recept = {
        'portratt': ([foto(i) for i in range(n)],
                     f'{fotona} Make a new studio portrait photograph of this man in colour. {samma} Head and shoulders, seen straight from the front, his head upright and '
                     'level, looking straight into the camera with a calm, neutral expression and his mouth closed. Both eyes are open and fully visible. No sunglasses and no '
                     f'hat. {skjortan}; only the collar and shoulders show. {studion}',
                     f'porträttet rakt framifrån i färg, ur personens {n} egna foton'),
        'helfigur': ([portratt, *(foto(i) for i in med)],
                     f'The first reference image is a studio portrait of a man; {"the second is another photo" if len(med) == 1 else "the others are other photos"} of the same man. '
                     f'Make a full-length studio photograph of him, in the same light and against the same background as the portrait. {samma} He stands upright and '
                     'relaxed, seen straight from the front, from head to feet with a little room above his head and below his shoes, his feet a little apart, his arms '
                     'hanging straight down at his sides with both hands open and fully visible, fingers relaxed. He looks straight into the camera with a calm, neutral '
                     f'expression. {kroppen} {skjortan}, tucked into {byxor}, and {skor}. {studion}',
                     'helfiguren rakt framifrån, ur porträttet och ' + ('ett källfoto. Kroppen syns inte i fotona och är bildmodellens: en vanlig vuxen kropp' if a.bara_ansiktet else 'källfotona')),
        'halvfigur': ([portratt, helfigur],
                      'The first reference image is a studio portrait of a man and the second a full-length photo of the same man. Make a half-length studio photograph of '
                      f'him, from the top of his head down to his thighs, in the same clothes, the same light and against the same background. {samma} His body is turned a '
                      'little to one side, about thirty degrees, and his face is turned toward the camera; he looks into the camera with a calm, neutral expression. His arms '
                      'hang down at his sides, and both hands are open and fully visible, with relaxed fingers. The same build and proportions as in the full-length photo, '
                      f'with normal-sized hands. {skjortan}, tucked into {byxor}. {studion}',
                      'halvfiguren, kroppen vriden en aning, ur porträttet och helfiguren')}
    anrop = {}
    for nr, (sort, namn) in enumerate(STANDARD, 1):
        if finns[sort]:
            continue
        ref, text, vad = recept[sort]
        anrop[namn] = {
            'name': f'{NAMN}-{OMG}standardbild-{namn}',
            'what': (f'Standardbild {nr} av 3 för en ny dealer (personen/bilder/{a.person}): {vad}. GPT Image 2.6 Sunburst, {STD_BILD["ratio"]}, stående som de befintliga '
                     'personernas bilder. ' + (f'{sum("omskalat_till" in x for x in kalla)} av fotona är omskalade för anropet. ' if sort == 'portratt' and any('omskalat_till' in x for x in kalla) else '')
                     + 'Fotona lämnar datorn när anropet läggs: foton av en riktig person bara på Jakobs ord.'),
            'endpoint': '/v1/text_to_image', 'expectCredits': anropets_pris({**STD_BILD, 'referenceImages': ref}), 'ut': rel(fil(sort)),
            'body': {**STD_BILD, 'outputFormat': 'jpeg', 'promptText': text, 'referenceImages': ref}}
    # (standardbilderna görs av anropen här: i kännetecknet räknas de med sin sökväg, också den som redan är gjord)
    for namn, kropp in anrop.items():
        skriv_anrop(A / f'{namn}.json', kropp, utseende, gors=lambda sokvag: sokvag in {rel(fil(sort)) for sort, _ in STANDARD})
    summa = sum(k['expectCredits'] for k in anrop.values())
    rad = prisraden(STD_BILD)   # (raden anropen prissattes ur)
    (A / 'kostnad.json').write_text(json.dumps({
        'krediter': {'standardbilder': summa},
        'om': (f'Runways krediter (0,01 dollar styck). Standardbilderna ur personens egna foton (GPT Image 2.6 Sunburst, {STD_BILD["ratio"]}, hög kvalitet, JPEG): '
               f'{rad["perImage"]} per bild och {rad.get("perReferenceImage", 0)} per referensbild (pristabellen i {rel(PRISFIL)}). Porträttet har källfotona som referensbilder, '
               'helfiguren porträttet och ' + ('det största källfotot' if a.bara_ansiktet else 'källfotona') + ', halvfiguren porträttet och helfiguren. '
               + ', '.join(f'{k} {v["expectCredits"]}' for k, v in anrop.items()) + f': {summa} krediter.'),
        'kroppen': ('gissad av bildmodellen: källfotona visar bara ansiktet (--bara-ansiktet), så kroppen och händerna är inte mätta ur ett foto. Måtten steg 1 läser ur '
                    'helfiguren och halvfiguren (längden, axlarna, armarna, bålen, händerna) är då en vanlig vuxen kropps, inte personens' if a.bara_ansiktet else
                    'ritad av bildmodellen efter källfotona: måtten steg 1 läser är så nära personens som fotona visar kroppen. Visar de bara ansiktet: kör om med --bara-ansiktet'),
        'kroppen_matt_ur_foto': not a.bara_ansiktet,
        'utseende': utseende,
        'kallfoton': kalla,
        **({'utanfor': utanfor} if utanfor else {}),
        'om_fotona': (f'Ett foto vars kortaste sida är under {KALLA_MINST} bildpunkter skickas förstorat dit, och ett vars längsta är över {KALLA_STORST} förminskat dit '
                      f'(Runway avråder från referensbilder under 640 x 640 och över 4K, assets/inputs.md): en vanlig omskalning i {rel(STD)}/, källfotot rörs inte. '
                      'Förstoringen lägger inget till i bilden; fotot är med för vinkeln och färgerna. svartvitt: fotot har ingen färg, och anropets text säger det.'),
        'ordning': list(anrop),
        'anrop': [{'ordning': i, 'fil': rel(A / f'{x}.json'), 'namn': anrop[x]['name'], 'sort': 'standardbild', 'vad': anrop[x]['what'], 'krediter': anrop[x]['expectCredits'],
                   'ut': anrop[x]['ut']} for i, x in enumerate(anrop, 1)],
        'lagg': ('node filmen/runway-api.ts place <anrop.json> från repots rot, i ordningen ovan, på Jakobs ja i chatten; sedan node filmen/runway-api.ts collect <namn> <ut>: '
                 'varje bild sparas där anropets "ut" säger, och ses innan nästa läggs (den är referensbild i nästa). En bild som inte håller tas bort och görs om med '
                 f'--steg 0 --omgang <namn> (anropets namn tas en enda gång). Sedan steg 1: python personen/ny_dealer.py {a.person} --steg 1-4')},
        ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'standardbildernas anrop i {rel(A)}: ' + ', '.join(f'{k} {v["expectCredits"]}' for k, v in anrop.items()) + f', allt {summa} krediter; {n} källfoton'
          + (f', {len(sv)} svartvita' if sv else '') + (f', {sum("omskalat_till" in x for x in kalla)} omskalade' if any('omskalat_till' in x for x in kalla) else '')
          + ('; kroppen är bildmodellens gissning, inte mätt ur ett foto' if a.bara_ansiktet else ''), flush=True)
    for x in utanfor:
        print(f'  utanför: {x}', flush=True)


# ------------------------------------------------------------------------------------------------ 1 matt

def steg_matt():
    if not any(standardbilden(sort) for sort, _ in STANDARD):
        sys.exit(f'steg 1: personen/bilder/{a.person}/ har ingen av standardbilderna (1-portratt, 2-helfigur, 3-halvfigur)'
                 + (f'. Källfoton finns i {rel(KALLA)}/: kör --steg 0, som skriver anropen som gör standardbilderna, och lägg dem först' if kallfotona()[0] else ''))
    ARB.mkdir(parents=True, exist_ok=True)
    if not a.utseende and (STD / 'anrop' / 'kostnad.json').exists():   # (sagt i steg 0: det står kvar i personfilen)
        a.utseende = json.loads((STD / 'anrop' / 'kostnad.json').read_text(encoding='utf-8')).get('utseende')
    # (mätningen skriver personens fil och ritningen där de hör hemma: personen/personer/<person>.json och ARB/matning.png)
    r = kor([PY_MP, '-I', ROT / 'matt-ur-bilder' / 'matt_ur_bilder.py', a.person, '--namn', NAMN, '--ritning'])
    if r.returncode:
        sys.exit('steg 1 (måtten) föll')
    p = json.loads(PFIL.read_text(encoding='utf-8'))
    if a.utseende:
        p['utseende'] = a.utseende
        PFIL.write_text(json.dumps(p, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')


# ------------------------------------------------------------------------------------------------ 2 docka

def namnet_ledigt():
    """Stannar, innan något steg skriver något, om dockans namn redan är taget: grunddockans, mannens, en riktig dealers i
    filmen, en dockas i dockan/bygge/bygg_docka.py, eller en annan persons (hennes fil i personen/personer/ eller hennes rad i persondockor.ts).
    Steg 1 skriver personens fil, och bygg_docka.py läser varje personfil: ett taget namn ska aldrig nå dit. Steg 3 prövar
    det igen under registrets skrivlås, när dockan skrivs in."""
    andra = {n: json.loads(j).get('person') for n, j in las_persondockor().items()}
    varfor = namnet_upptaget(NAMN, a.person, andra)
    if varfor:
        sys.exit(f'{varfor}. Ge den här personens docka ett eget namn med --namn')


def steg_docka():
    """Dockan byggd i Blender under låset för grafikkortet och headless Chrome (skydd.py, samma lås som
    studion/verktyg/se-sidor.ts och dockan/verktyg/titta.ts): ett för alla arbetskopior, i huvudkopians slask."""
    las = gpu_laset(CASINO)
    rad = f'ny_dealer.py {a.person} (Blender, bygg_docka.py --kon {NAMN}) {time.strftime("%Y-%m-%dT%H:%M:%S")} pid {os.getpid()}'
    if not ta_gpu_laset(las, rad):
        sys.exit(f'steg 2: låset för grafikkortet ({las}) har varit upptaget i 20 minuter av en körning som ger sin puls: kör steg 2 när den är klar')
    try:
        kod = kor_med_puls([blender(), '-b', '--python-exit-code', '1', '--python', BYGGE / 'bygg_docka.py', '--', '--kon', NAMN], lambda: puls(las, rad))
    finally:
        slapp(las, rad)
    if kod is None:
        sys.exit(f'steg 2: låset för grafikkortet togs över av en annan körning medan Blender arbetade ({las}: ingen puls på 20 minuter). '
                 'Blender är stängt och dockan inte byggd; kör steg 2 igen')
    if kod or not MODELL.exists():
        sys.exit('steg 2 (dockan) föll')


# ------------------------------------------------------------------------------------------------ 3 system

PERSONDOCKOR_START = 'export const PERSONDOCKOR: Record<string, PersonDocka> = {'


def persondockornas_text():
    """persondockor.ts som den ligger: texten, var dockornas rader står i den (text[fran:till], radslutet före första raden
    och raderna), och raderna, en per docka: {namn: JSON-text}. En rad som inte går att läsa stoppar: registret tolkas
    aldrig som kortare än det är, så att ingen docka tappas när det skrivs om."""
    text = PERSONDOCKOR.read_text(encoding='utf-8')
    i = text.find(PERSONDOCKOR_START)
    if i < 0 or (i and text[i - 1] != '\n'):
        sys.exit(f'{REGISTRET}: raden "{PERSONDOCKOR_START}" finns inte; registret skrivs av ny_dealer.py steg 3 och ändras aldrig för hand')
    fran = i + len(PERSONDOCKOR_START)
    if text.startswith('};', fran):   # (inga dockor)
        return text, fran, fran, {}
    till = text.find('\n};', fran) + 1
    if not text.startswith('\n', fran) or not till:
        sys.exit(f'{REGISTRET}: dockornas rader står inte mellan "{PERSONDOCKOR_START}" och en rad "}};"')
    rader = {}
    for rad in text[fran + 1:till].splitlines():
        m_ = re.fullmatch(r'  ([a-z][a-z0-9]*): (\{.*\}),', rad)
        varfor = None if m_ else 'den har inte formen "  namn: {…},"'
        if m_:
            try:
                d = json.loads(m_.group(2))
                varfor = ('dockans mått är inget objekt' if not isinstance(d, dict) else
                          f'dockan {m_.group(1)} står redan på en rad ovanför' if m_.group(1) in rader else None)
            except ValueError as fel:
                varfor = f'dockans mått är inte JSON: {fel}'
        if varfor:
            sys.exit(f'{REGISTRET}: raden "{rad.strip()[:70]}" går inte att läsa ({varfor}). Registret skrivs bara av ny_dealer.py steg 3: '
                     'rätta raden för hand, eller ta bort den och kör steg 3 för den personen igen')
        rader[m_.group(1)] = m_.group(2)
    return text, fran, till, rader


def las_persondockor():
    """Raderna i persondockor.ts, en per docka: {namn: JSON-text}; inga utan registret (persondockornas_text)."""
    return persondockornas_text()[3] if PERSONDOCKOR.exists() else {}


def skriv_persondockor(text, fran, till, rader):
    """Registret med dockornas rader bytta mot raderna, i namnordning; det som står före och efter dem står kvar. Skrivs
    genom en tillfällig fil (skydd.py skriv_over), under skrivlåset som den som läste registret håller, och bara medan
    filen ännu har texten som lästes (en ändring för hand tar inget lås)."""
    kropp = ''.join(f'  {n}: {j},\n' for n, j in sorted(rader.items()))
    skriv_over(PERSONDOCKOR, text[:fran] + (f'\n{kropp}' if kropp else '') + text[till:], text)


def steg_system():
    r = kor(['node', 'dockan/verktyg/docka-matt.ts', '--fil', rel(MODELL)], fanga=True)
    rad = next((x for x in r.stdout.splitlines() if x.startswith('DOCKAN (')), None)
    if r.returncode or not rad:
        sys.exit('steg 3: docka-matt.ts mätte inte modellen')
    # (verktyget skriver dockans mått som JSON, och de läses som data: ett svar som inte är JSON körs aldrig som kod)
    try:
        d = json.loads(rad.split(' i doll.ts form: ', 1)[1])
        pl = d['place']
        kroppen = {'shouldersApart': pl['shouldersApart'], 'head': pl['head'], 'headRadius': pl['headRadius'],
                   'upperArm': d['upperArm'], 'forearm': d['forearm'], 'trunk': pl['trunk'], 'neck': pl['neck'], 'hand': d['hand']}
    except (ValueError, IndexError, KeyError, TypeError):
        sys.exit(f'steg 3: docka-matt.ts gav inte dockans mått som JSON (raden "{rad[:120]}"): inget skrevs i {REGISTRET}')
    p = json.loads(PFIL.read_text(encoding='utf-8'))
    post = {'person': a.person, 'model': MODELL.name, **({'kvinna': True} if vem(p.get('utseende')) == 'kvinna' else {}), **kroppen,
            'about': {'all': f'{NAMN.capitalize()}: en persons docka ur sina egna bilder ({rel(PFIL)}, mätta av personen/matt-ur-bilder/matt_ur_bilder.py), '
                             f'grunddockan skalad efter personen (dockan/bygge/bygg_docka.py --kon {NAMN}: grunddockans mått utom '
                             f'{", ".join(p["docka"]["passa"]) or "inget"} ur mätningen) och mätt på modellen {rel(MODELL)} '
                             f'(dockan/verktyg/docka-matt.ts --fil); sitter vid livebordet där grunddockan sitter och spelar hennes hela samling; ansiktet vårt eget',
                      'upperArm': f'mätt på modellen: {d["upperArm"]} m', 'forearm': f'mätt på modellen: {d["forearm"]} m',
                      'hand': f'mätt på modellen, byggd i storleken {p["docka"].get("handen") or las_matt()["grund"]["handen"]} (dockan/bygge/bygg_docka.py HANDEN): den gemensamma kroppens former (doll.ts KROPPENS_HAND) med modellens egna ben och toppar; lägena i hand.at är den gemensamma kroppens och gäller inte vid bordet',
                      'reach': 'armarnas summa gånger 0,972, som mannens'}}
    # Läsningen, prövningen av namnet och skrivningen är ett steg under registrets skrivlås (samma som lagret/write-lock.ts):
    # två körningar som skriver samtidigt tappar aldrig varandras docka, och ett namn som en annan körning har gett en annan
    # person sedan namnet prövades skrivs inte över.
    with skrivlas(CASINO, REGISTRET):
        text, fran, till, rader = persondockornas_text()
        varfor = namnet_upptaget(NAMN, a.person, {n: json.loads(j).get('person') for n, j in rader.items()})
        if varfor:
            sys.exit(f'{varfor}: en annan körning gav dockan det namnet medan den här arbetade. Ge den här personens docka ett eget namn med --namn')
        rader[NAMN] = json.dumps(post, ensure_ascii=False, separators=(',', ':'))
        skriv_persondockor(text, fran, till, rader)
    print(f'skrev {NAMN} i {rel(PERSONDOCKOR)}: axlarna {pl["shouldersApart"]} m, armarna {d["upperArm"]}/{d["forearm"]} m, bålen {pl["trunk"]} m, huvudets radie {pl["headRadius"]} m')


# ------------------------------------------------------------------------------------------------ 4 rorelser

def steg_rorelser():
    r = kor(['node', 'dockan/verktyg/lyft-till-docka.ts', '--docka', NAMN])
    if r.returncode or not SAMLING.exists():
        sys.exit('steg 4: lyft-till-docka.ts föll')
    r = kor(['node', 'dockan/verktyg/lyft-kolla.ts', '--docka', NAMN], fanga=True)
    KORNING.mkdir(parents=True, exist_ok=True)   # (steg 4 för sig, för en person vars mått inte mättes här: mappen finns inte än)
    (KORNING / 'lyft-kolla.txt').write_text(r.stdout, encoding='utf-8')
    print('lyft-kolla:', 'inga spärrar' if r.returncode == 0 else 'SPÄRRAR (se ovan)', flush=True)
    kroppens_sparr(kroppsprovet())


KROPPSPROV = korning('kropp-prov.json')   # kroppsprovets svar för dockan (steg 4), som steg 5-6 läser


def kroppsprovet():
    """Kroppsprovet på dockan (dockan/verktyg/kropp-prov.ts --docka): varje rörelse i hennes samling prövad mot hennes egen
    kropp. Svaret sparas bredvid körningens andra filer och ges tillbaka."""
    r = kor(['node', 'dockan/verktyg/kropp-prov.ts', '--docka', NAMN, '--json'], fanga=True)
    try:
        svar = json.loads(r.stdout[r.stdout.index('['):])[0]
    except (ValueError, IndexError):
        sys.exit(f'kroppsprovet (dockan/verktyg/kropp-prov.ts --docka {NAMN}) gav inget svar: utan det filmas dockan inte och inga anrop skrivs (steg 4 bygger hennes rörelser och prövar dem)')
    KROPPSPROV.parent.mkdir(parents=True, exist_ok=True)
    KROPPSPROV.write_text(json.dumps(svar, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    return svar


SLAGORD = {'armbagen-hoppar': 'armbågen hoppar', 'handen-nar-inte': 'handen når inte dit den ska', 'armen-i-balen': 'armen går in i bålen',
           'handleden-knackt': 'handleden är knäckt', 'armen-utstrackt': 'armen är fullt utsträckt (rak)'}


def filmens_rorelser():
    """De rörelser steg 5-6 filmar i den här körningen, som kroppsprovets spärr gäller: med steg 5 de argumenten väljer,
    givens till --plats (giv), eller med --fran-vilan sekvensens (vägen till skon, givarna till platserna i --plats och
    vägen hem: sekvensen); med steg 6 för sig de omgångens dockfilm är filmad efter (dockans-rutor.json giv och
    sekvens.rorelser), som anropen skrivs ur. En rörelse som dockan inte har (ingen samling än) är inte med: steg 5 säger
    själv att den saknas."""
    R = UT / 'dockans-rutor.json'
    if 5 not in KOR and R.exists():
        r = json.loads(R.read_text(encoding='utf-8'))
        namn = (r.get('sekvens') or {}).get('rorelser') or [r.get('giv')]
    else:
        namn = [rorelsen(k) for k in sekvensen()] if a.fran_vilan else [giv()]
    return {x for x in namn if x}


def kroppens_sparr(svar):
    """Säger i klartext vad dockans kropp inte klarar i rörelserna (kroppsprovets svar), och stannar före steg 5-6 vid de
    hårda felen, en armbåge som hoppar eller en hand som inte når, i en rörelse som steg 5-6 filmar i körningen
    (filmens_rorelser), om inte --trots-kroppen säger att det ska gå ändå. Ett hårt fel i en rörelse som inte filmas sägs
    och stoppar inte: en beställning för plats 4 stannar inte på en giv till plats 7."""
    harda = svar.get('harda', [])
    for rad in svar.get('utanforGranserna', []):
        print(f'kroppsprovet: OBS {rad}: kroppen ligger utanför det provet är prövat för', flush=True)
    for slag, x in svar.get('summa', {}).items():
        if x['rorelser'] and slag not in ('armbagen-hoppar', 'handen-nar-inte'):
            print(f'kroppsprovet: {SLAGORD.get(slag, slag)} i {x["rorelser"]} av {svar["rorelser"]} rörelser ({x["rutor"]} rutor): det stoppar inte, men syns i dockans film', flush=True)
    if not harda:
        print(f'kroppsprovet: inga hårda fel för {NAMN}: ingen armbåge hoppar, och handen når överallt ({rel(KROPPSPROV)})', flush=True)
        return
    print(f'kroppsprovet: HÅRDA FEL för {NAMN} i {len({h["rorelse"] for h in harda})} rörelser:', flush=True)
    for h in harda[:12]:
        print(f'  {h["rorelse"]}: {h["ord"]}', flush=True)
    if len(harda) > 12:
        print(f'  … och {len(harda) - 12} till ({rel(KROPPSPROV)})', flush=True)
    if not KOR & {5, 6}:
        return   # (steg 4 för sig säger felen och slutar: det är dockfilmen och anropen som stoppas)
    filmas = filmens_rorelser()
    stoppar = sorted({h['rorelse'] for h in harda if h['rorelse'] in filmas})
    if not stoppar:
        print(f'kroppsprovet: inget av de hårda felen är i en rörelse som filmas nu ({", ".join(sorted(filmas)) or "ingen"}): de stoppar inte, '
              'men stoppar en körning som filmar de rörelserna', flush=True)
        return
    if not a.trots_kroppen:
        sys.exit(f'Stannar före steg {min(KOR & {5, 6})}: dockan {NAMN} klarar inte rörelserna med sin kropp i det som filmas nu ({", ".join(stoppar)}; ovan), '
                 f'och felen skulle synas i dockfilmen och i varje film som görs efter den. Rätta orsaken i bygget (dockan/verktyg/lyft-till-docka.ts) '
                 f'eller måtten och kör steg 4 igen, eller gå vidare ändå med --trots-kroppen.')
    print(f'kroppsprovet: --trots-kroppen: går vidare trots de hårda felen i {", ".join(stoppar)}', flush=True)


def kroppen_provad():
    """Före dockfilmen (steg 5) och anropen (steg 6): kroppsprovets spärr. Steg 5 kör provet om steg 4 inte just gjorde det;
    steg 6 ensamt läser svaret som finns sparat, och kör provet själv när inget finns (en körning från före provet, eller en
    vars svar är borttaget): inget betalt anrop skrivs för en docka som ingen har prövat."""
    if 4 in KOR:
        return   # (steg 4 har just prövat och sagt till)
    if 5 in KOR or not KROPPSPROV.exists():
        kroppens_sparr(kroppsprovet())
    else:
        kroppens_sparr(json.loads(KROPPSPROV.read_text(encoding='utf-8')))


# ------------------------------------------------------------------------------------------------ 5 film

STILLA = 0.01   # m: två rutor där handlederna, huvudet och kortet ligger närmare än så är samma ställning


def stallning(f):
    """Det som syns av en ställning i en ruta: handlederna, pekfingrarnas toppar, huvudet och kortets mitt (meter,
    livebordets linsvärld)."""
    return [f['R']['w'], f['L']['w'], f['R']['p'][8], f['L']['p'][8], f['h'], f['card']['c']]


def skillnad(f1, f2):
    return max(sum((x - y) ** 2 for x, y in zip(p, q)) ** 0.5 for p, q in zip(stallning(f1), stallning(f2)))


def kanten_mot(kort, kamera):
    """Hur mycket av kortets yta kameran ser: framsidans normal mot riktningen till kameran (0: kortet står med kanten mot
    kameran och syns bara som ett streck; positivt framsidan, negativt ryggen). kamera: den valda kameran (kameran nedan)."""
    c, nn = kort['c'], kort['n']
    mot = [kamera['position'][i] - c[i] for i in range(3)]
    return sum(nn[i] * mot[i] for i in range(3)) / math.sqrt(sum(x * x for x in mot))


KANT = 0.2    # under det står kortet med kanten mot kameran: ett streck under handen, som en bildmodell inte ser som ett kort
SYNS = 0.3    # så mycket av ytan ska synas i rutan som tas i stället


def kortets_form(kort):
    """Hur kortet står, ur dess egna tal: lutningen mot filten i grader, och i ord (plant, på högkant på en kortkant, på en
    långkant eller lutat). Långsidans lodräta del säger vilken kant det står på."""
    lutar = round(math.degrees(math.acos(min(1.0, abs(kort['n'][1])))))
    lodrat = abs(kort['l'][1])
    return lutar, ('flat' if lutar < 15 else 'standing upright on its short edge' if lutar > 60 and lodrat > 0.7 else
                   'standing on its long edge' if lutar > 70 and lodrat < 0.3 else f'tilted about {round(lutar, -1)} degrees')


def kortets_sida(kort, kamera):
    """Vilken sida av kortet kameran ser, i ord."""
    sett = kanten_mot(kort, kamera)
    return ('almost hidden: its edge is toward the camera, so only a thin line of it shows under the palm' if abs(sett) < KANT else
            'its white face toward the camera' if sett > 0 else f'its {RYGGORD} back toward the camera')


def rutorna(rorelse, antal, kamera):
    """Rutorna efter RÖRELSENS EGNA HÄNDELSER (made.times), inte jämnt i tiden (den första filmen av en persons giv, domarens
    Nja 2026-11-27: tre nästan likadana bilder vid skon, där dockan står still, fick Kling 4 att hitta på ett tidigt drag och
    bära kortet lodrätt högt i luften): första och sista rutan, och emellan kortet halvvägs ur skon, kortet på filten på väg
    in, bytet, vändningens början, strax innan framsidan syns, kortet plant på väg på plats, kortet liggande med fingret på,
    och pekfingret av kortet (vila: fingret vilar på kortet från ligger till vila, så en ruta däremellan är samma ställning
    som den med fingret på). En ruta där dockan står i samma ställning som i den förra valda (STILLA) tas inte; högst 8 mellanbilder
    (Kling 4). Takten rättas efteråt (filmen/efterarbete/i-dockans-takt.ts parar varje bild med sin dockruta), så
    bilderna behöver inte ligga jämnt."""
    T, F = rorelse['made']['times'], rorelse['frames']
    n = min(antal, len(F))
    mitt = lambda x, y: (T[x] + T[y]) // 2
    handelser = [mitt('pull', 'leaves'), mitt('leaves', 'meet'), T['meet'], T['vandFran'], T['framsidan'] - 1, mitt('plan', 'ligger'),
                 T['ligger'] + 1, T['vila'] + 2]
    # Ett kort i handen som står med kanten mot kameran syns bara som ett streck (en persons tredje omgång: ruta 33, mitt i
    # vändningen under handen): rutan flyttas till den närmaste inom två rutor där kortets yta syns, och där flera är lika
    # nära den där mest syns; finns ingen står rutan kvar, och texten säger att kortet är dolt (kortets_lage).
    for i, k in enumerate(handelser):
        if T['leaves'] <= k < T['plan'] and abs(kanten_mot(F[k]['card'], kamera)) < KANT:
            nara = [j for j in range(k - 2, k + 3) if 0 < j < n - 1 and abs(kanten_mot(F[j]['card'], kamera)) >= SYNS]
            if nara:
                handelser[i] = min(nara, key=lambda j: (abs(j - k), -abs(kanten_mot(F[j]['card'], kamera))))
    valda = [0]
    for k in sorted(set(handelser)):
        if 0 < k < n - 1 and skillnad(F[valda[-1]], F[k]) > STILLA:
            valda.append(k)
    while len(valda) > 1 and skillnad(F[valda[-1]], F[n - 1]) <= STILLA:   # (inte samma ställning som sista rutan)
        valda.pop()
    return [*valda[:9], n - 1]


def handens_form(P):
    """En hands form ur dess 21 punkter: hur många av de fyra fingrarna som är inböjda (toppen närmare knogen än 60 % av
    fingrets längd) eller böjda (under 80 %), i ord."""
    kvoter = [math.dist(P[kn], P[kn + 3]) / sum(math.dist(P[kn + i], P[kn + i + 1]) for i in range(3)) for kn in (5, 9, 13, 17)]
    inbojda = [k for k in kvoter if k < 0.6]
    if len(inbojda) >= 3:
        # (hur hårt: en knuten näve har toppen vid knogen, under 0,4 av fingrets längd; den riktiga dealerns hand på det lagda
        # kortet är löst böjd, och "a closed fist" gav en hårt knuten näve i bilden, domaren 2026-11-27)
        return ('a closed fist, the fingers curled in' if sum(inbojda) / len(inbojda) < 0.4 else
                'loosely closed, the fingers curled under and relaxed, not clenched')
    if len(inbojda) == 2:
        return 'half closed'
    # (fingrar böjda men inte inböjda, kvoter kring 0,65–0,8: högern i handbytet, där "open, the fingers straight" gick emot
    # dockans krökta hand, granskaren 2026-11-30)
    return 'half closed, the fingers bent' if sum(k < 0.8 for k in kvoter) >= 3 else 'open, the fingers straight'


def kortets_lage(ruta, kamera):
    """Kortet i en ruta ur dockans egna tal, i ord för bildmodellen (inga fasta meningar om kortet: rörelsen avgör): hur
    högt över filten dess lägsta och högsta hörn är, hur det lutar, vilken sida kameran ser, om det är under eller över
    handen som håller det, och var pekfingrets topp är på kortet sett i bilden. Rörelsens card: mitten c, långsidan l,
    framsidans normal n; filten är y = 0; händernas 21 punkter p (4 tummens topp, 8 pekfingrets, 0 handleden, 5 och 17
    knogarna). Det som sägs i bildens termer räknas ur kameran (kameran nedan): bildens höger är kamerans hoger och bildens
    överkant dess bort, på filten (för livebordets kamera världens +x och -z; från en annan plats är bilden vriden kring
    lodlinjen), och sidan den ser och vad som är framför och bakom kortet ur var den står. Det som sägs ur dealerns kropp
    (hans högra hand) och ur bordet (höjden över filten) är detsamma från varje kamera."""
    B, H = 0.063, 0.088   # kortet (standarden/space.ts CARD)
    kort = ruta['card']
    c, l, nn = kort['c'], kort['l'], kort['n']
    hoger, bort = kamera['hoger'], kamera['bort']
    dot = lambda p, q: sum(x * y for x, y in zip(p, q))
    sub = lambda p, q: [x - y for x, y in zip(p, q)]
    w = [nn[1] * l[2] - nn[2] * l[1], nn[2] * l[0] - nn[0] * l[2], nn[0] * l[1] - nn[1] * l[0]]
    hojder = [c[1] + s * H / 2 * l[1] + u * B / 2 * w[1] for s in (-1, 1) for u in (-1, 1)]
    lag, hog = max(0.0, min(hojder)), max(hojder)
    lutar, form = kortets_form(kort)
    sett = kanten_mot(kort, kamera)
    sida = kortets_sida(kort, kamera)
    # pekfingrets topp på kortet, sett i bilden: dess läge mot kortets mitt åt bildens höger och åt bildens överkant (bort
    # från kameran), i andelar av kortets halva utsträckning åt det hållet
    ex, ez = (abs(dot(l, hoger)) * H + abs(dot(w, hoger)) * B) / 2, (abs(dot(l, bort)) * H + abs(dot(w, bort)) * B) / 2

    def fingret(hand):
        """Var tummens eller pekfingrets topp vilar på kortet (den som ligger på det; tummen först: dealern håller kortet
        med tummen), och om handen är en knuten näve (fyra fingrar inböjda mot handflatan) eller öppen."""
        P = ruta[hand]['p']
        for i, vem in ((4, 'thumb tip'), (8, 'index fingertip')):
            topp = P[i]
            fx, fz = dot(sub(topp, c), hoger) / max(ex, 1e-3), dot(sub(topp, c), bort) / max(ez, 1e-3)   # åt bildens höger, och åt dess överkant
            if abs(fx) > 1.15 or abs(fz) > 1.15 or topp[1] - c[1] > 0.012:   # (toppens punkt ligger fingrets radie från det den rör, 6-8 mm)
                continue
            upp = 'upper' if fz > 0.35 else 'lower' if fz < -0.35 else ''
            sid = 'left' if fx < -0.35 else 'right' if fx > 0.35 else ''
            kant = 'corner' if upp and sid and max(abs(fx), abs(fz)) > 0.7 else 'edge' if max(abs(fx), abs(fz)) > 0.7 else 'part'
            var = f'{upp} {sid}'.strip() or 'middle'
            return (f'his {"right" if hand == "R" else "left"} hand is {handens_form(P)}, and its {vem} rests on the {var} {kant} of the card '
                    f'as seen in the picture' + ('; no finger points' if i == 4 else ''))
        return None
    if hog < 0.004:
        pa = fingret('R') or fingret('L')
        return f'The card lies flat on the felt, {"face up" if nn[1] > 0 else "back up"}' + (f'; {pa}.' if pa else '.'), hog
    # handen som håller kortet: den vars tumme och pekfinger är närmast kortets mitt; under eller över den
    hand = min(('R', 'L'), key=lambda h: min(math.dist(ruta[h]['p'][i], c) for i in (4, 8)))
    handflata = sum(ruta[hand]['p'][i][1] for i in (0, 5, 17)) / 3
    handen = 'right' if hand == 'R' else 'left'
    # (under handen bara när hela kortet är under handflatan: med mitten under men högsta hörnet över står kortet bredvid
    # handen, som i handbytet, granskaren 2026-11-30)
    under = (f'carried under his {handen} hand, below its palm' if hog < handflata else
             f'held up in his {handen} hand, above its palm' if c[1] > handflata else f'held beside his {handen} hand, at the height of its palm')
    nedre = 'its lower edge touching the felt' if lag < 0.005 else f'its lowest corner {round(lag * 100)} cm above the felt'
    upp = [0, 1, 0] if lutar > 45 else bort   # bildens upp på kortet: lodrätt för ett stående kort, bort från kameran för ett liggande

    def greppet(hand):
        """Hur handen håller ett kort som står på kant, ur var dess fingertoppar är mot kortet: tummen och fingrarna framför
        kortet (på kamerans sida) eller bakom det, och vid vilken del av kortet i bilden. None när ingen topp är vid kortet.
        (Var en topp vilar på kortet sett uppifrån, fingret, säger inget om ett kort som står: där är greppet om kanten saken.)"""
        P = ruta[hand]['p']
        vid = {i: d for i, d in ((i, sub(P[i], c)) for i in (4, 8, 12, 16, 20))
               if abs(dot(d, nn)) < 0.04 and abs(dot(d, l)) < H / 2 + 0.02 and abs(dot(d, w)) < B / 2 + 0.03}
        if not vid:
            return None
        halva = max(abs(dot(l, upp)) * H, abs(dot(w, upp)) * B) / 2 or 1
        hojd = sum(dot(d, upp) for d in vid.values()) / len(vid) / halva
        del_ = 'lower edge' if hojd < -0.7 else 'lower part' if hojd < -0.3 else 'upper edge' if hojd > 0.7 else 'upper part' if hojd > 0.3 else 'middle'
        var = lambda d: 'in front of it' if dot(d, nn) * sett > 0 else 'behind it'
        fingrar = [d for i, d in vid.items() if i != 4]
        delar = ([f'the thumb {var(vid[4])}'] if 4 in vid else []) + (
            [f'the fingertips {var([sum(d[k] for d in fingrar) / len(fingrar) for k in range(3)])}'] if fingrar else [])
        return f'his {"right" if hand == "R" else "left"} hand is {handens_form(P)}, and holds the card at its {del_}: {", ".join(delar)}'
    pa = (greppet(hand) if lutar > 45 else None) or fingret(hand)
    # båda händernas grepp: var varje hands fingrar är på kortet (dess övre eller nedre del i bilden) och om de är framför
    # det (på kamerans sida) eller bakom
    grepp = []
    for h, namn_ in (('L', 'left'), ('R', 'right')):
        nara = [q for q in (ruta[h]['p'][i] for i in (4, 8, 12, 5, 9)) if abs(dot(sub(q, c), nn)) < 0.03
                and abs(dot(sub(q, c), l)) < H / 2 + 0.01 and abs(dot(sub(q, c), w)) < B / 2 + 0.01]
        if not nara:
            continue
        hojd = sum(dot(sub(q, c), upp) for q in nara) / len(nara) / (max(abs(dot(l, upp)) * H, abs(dot(w, upp)) * B) / 2 or 1)
        framfor = sum(dot(sub(q, c), nn) for q in nara) * sett > 0
        grepp.append(f'his {namn_} hand is at its {"upper end" if hojd > 0.3 else "lower part" if hojd < -0.3 else "middle"}, '
                     f'{"in front of it" if framfor else "behind it"}')
    mellan = (f'; it is held between both hands: {" and ".join(grepp)}' if len(grepp) == 2 else '')
    return (f'The card is {under}, low over the felt, {form}, {sida}: {nedre}, its highest corner {round(hog * 100)} cm above the felt'
            + mellan + (f'; {pa}' if pa else '') + '. It is carried low, close to the felt, never lifted high in the air.'), hog


def fas(t, T, plats, sist=False, kort=None):
    """Vad dockan gör i ruta t, ur rörelsens egna tider (made.times), i ord för bildmodellen (kortets höjd och lutning står
    för sig, kortets_lage). sist: givens sista ruta, redo vid skon igen. kort: rutans kort, så att vändningen sägs ur hur
    kortet ligger och inte bara ur tiderna (vänds kortet under handen kan framsidan vara uppe före lyftets framsidan)."""
    p = f'seat {plats}'
    if kort and t < T['plan'] and t >= T['vandFran'] and kort['n'][1] > 0.7:
        return f'The right hand, low over the felt, lays the card down toward {p}, face up; the left hand rests at the shoe.'
    if sist:
        return f'Ready at the shoe again: the dealt card lies face up at {p}, the right hand has come home and rests on the felt as the mannequin\'s does, and the left hand rests at the mouth of the shoe on the next card.'
    if t < T['pull']:
        return 'Ready at the shoe: the left hand rests at the mouth of the shoe with its fingertips on the front card; the right hand rests on the felt in front of the body, exactly as the mannequin\'s does.'
    if t < T['leaves']:
        return 'The left hand draws the front card out of the mouth of the shoe under its fingertips, flat and back up, sliding it along the felt; the right hand still rests on the felt.'
    if t < T['meet'] - 2:
        return 'The left hand has drawn the card out onto the felt and brings it, back up, low toward the middle in front of him; the right hand lifts a little from the felt and comes in toward the card.'
    # (hur kortet står, var det är mot handen och var fingret ligger på det står inte här utan i kortets_lage, ur rörelsens tal)
    if t < T['meet']:
        return 'The handover, low over the felt between the hands: the right hand takes the card from the left hand.'
    if t <= T['meet'] + 1:
        # (i bytets ruta har vänstern redan släppt kortet: dess fingertoppar 3–5 cm från kortet, granskaren 2026-11-30)
        return 'The handover, low over the felt between the hands: the right hand has just taken the card from the left hand, which opens beside it.'
    if t < T['vandFran']:
        return 'The right hand carries the card forward low over the felt; the left hand goes back toward the shoe.'
    if t < T['framsidan']:
        return f'The right hand, low over the felt, starts to turn the card over under the hand on its way to {p}; the left hand rests at the shoe.'
    if t < T['plan']:
        return f'The right hand, low over the felt, lays the card down toward {p}, face up; the left hand rests at the shoe.'
    if t < T['vila']:   # (pekfingret vilar på kortet från ligger till vila)
        return f'The card lies face up at {p} under his right hand; the left hand rests at the shoe.'
    return f'The right hand has just let go of the card lying face up at {p} and starts back home low over the felt; the left hand rests at the shoe.'


def rakna(film):
    """Rutorna i en film (räknade, inte lästa ur huvudet)."""
    return int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames',
                               '-of', 'csv=p=0', str(film)], capture_output=True, text=True, check=True, **BARN).stdout.strip())


def kameran(namn):
    """Kameran dockan filmas genom, i linsvärlden (meter), ur måtten: livebordets ('spel', standarden/table-live.ts
    liveFrame) eller en annan plats ('plats1' …, standarden/kameror.ts platsensKamera), och det som sägs om bilden ur den:
      position     var den står: för vilken sida av kortet den ser, och vad som är framför och bakom kortet
      bort, hoger  bildens överkant och bildens höger på filten: riktningen den ser åt lagd plant, och vinkelrätt mot den.
                   För livebordets kamera världens -z och +x; från en annan plats är bilden vriden kring lodlinjen
      fran_grader  varifrån den ser dealern: bäringen från hans plats bakom bordskanten, i grader från rakt framifrån,
                   positiv åt hans vänster (0 för livebordets kamera, cirka 46 för plats 1:s, vid skon)"""
    oga = 'liveFrame()' if namn == 'spel' else f'platsensKamera({int(namn[5:])})'
    kod = ("import {LIVE, liveFrame} from './standarden/table-live.ts'; " + ('' if namn == 'spel' else "import {platsensKamera} from './standarden/kameror.ts'; ")
           + f"const k = {oga}; process.stdout.write(JSON.stringify({{position: k.position, forward: k.forward, sitter: [LIVE.edge[0], 0, LIVE.edge[2] - LIVE.dealer.behindEdge]}}))")
    k = json.loads(subprocess.run(['node', '--input-type=module', '-e', kod], cwd=CASINO, capture_output=True, text=True, check=True, **BARN).stdout)
    pos, plant = k['position'], math.hypot(k['forward'][0], k['forward'][2])
    bort = [k['forward'][0] / plant, 0.0, k['forward'][2] / plant]
    return {'namn': namn, 'position': pos, 'bort': bort, 'hoger': [-bort[2], 0.0, bort[0]],
            'fran_grader': math.degrees(math.atan2(pos[0] - k['sitter'][0], pos[2] - k['sitter'][2]))}


BLICK = 5   # grader: närmare kameran än så går blicken in i den


def blicken(ruta, kamera):
    """Vart dockan ser i en ruta, sett från kameran: None när blicken går in i kameran (inom BLICK grader), annars hur många
    grader förbi den (avrundat till fem) och åt vilken sida av bilden. Rörelsens g är punkten blicken går mot och h huvudet.
    Blicken är rörelsens egen, från vilken kamera dockan än filmas: i vilan ser hon mot livebordets kamera
    (dockan/rorelsekatalog.json A1), alltså rakt fram över bordet och förbi en annan plats kamera."""
    ser, mot = ([p[i] - ruta['h'][i] for i in range(3)] for p in (ruta['g'], kamera['position']))
    dot = lambda p, q: sum(x * y for x, y in zip(p, q))
    vinkel = math.degrees(math.acos(max(-1.0, min(1.0, dot(ser, mot) / math.sqrt(dot(ser, ser) * dot(mot, mot))))))
    return None if vinkel < BLICK else {'grader': round(vinkel / 5) * 5, 'at': 'right' if dot(ser, kamera['hoger']) > 0 else 'left'}


def blick_i_ord(blick, rakt=True):
    """Blicken i vilan i ord för modellerna (blicken): in i kameran, eller rakt fram över bordet, förbi kameran åt en sida av bilden."""
    return f'{"straight " if rakt else ""}into the camera' if not blick else f'straight ahead across the table, past the camera toward the {blick["at"]} of the picture'


def vyn(kamera):
    """Varifrån kameran ser dealern, i ord för bildmodellen: framifrån (livebordets kamera), eller så många grader åt hans
    vänster eller höger om rakt framifrån (kamerans fran_grader, avrundat till fem)."""
    v = round(abs(kamera['fran_grader']) / 5) * 5
    return 'from the front' if not v else f'from about {v} degrees to his {"left" if kamera["fran_grader"] > 0 else "right"} of straight in front'


def klippets_fil(nr):
    """Den senaste levererade tagningen av klipp nr: klippet dess anrop säger ("ut") i omgångens anrop/klipp-<nr>.json, den
    första, eller klipp-<nr>-t<n>.json, den n:te (--om-klipp). Klippets fil bär anropets kännetecken
    (ut/klipp-<nr>-<kännetecken>.mp4; i en omgång från före det ut/klipp-<nr>.mp4, som dess anrop säger). Är ingen tagning
    levererad: den senastes fil, och finns inget anrop: ut/klipp-<nr>.mp4."""
    tagningar = sorted((int(m_.group(1) or 1), f) for f in (UT / 'anrop').glob(f'klipp-{nr}*.json')
                       if (m_ := re.fullmatch(rf'klipp-{nr}(?:-t(\d+))?\.json', f.name)))
    filer = [CASINO / x for _, f in reversed(tagningar) if (x := json.loads(f.read_text(encoding='utf-8')).get('ut'))]
    return next((f for f in filer if f.exists()), filer[0] if filer else UT / 'ut' / f'klipp-{nr}.mp4')


def forvalen():
    """Samlingens förval för dockan (samling-<docka>.json, steg 4): rörelsen för varje kort namn (p4, vantan-1); tom utan samling."""
    return json.loads(SAMLING.read_text(encoding='utf-8')).get('forval', {}) if SAMLING.exists() else {}


def standardgiven():
    """Standardgivens källa i dockans samling (samling-<docka>.json standard.kalla, lyft-till-docka.ts STANDARDGIV): danilo."""
    return (json.loads(SAMLING.read_text(encoding='utf-8')).get('standard') or {}).get('kalla', 'danilo') if SAMLING.exists() else 'danilo'


def rorelsen(kort):
    """Rörelsen för ett kort namn (p4, till-skon, hem): samlingens förval, och med --kalla givens variant från den källan
    (lyft-<docka>-p4-frasse) för en giv till kort 1 eller 2; None när dockan inte har någon."""
    if a.kalla and re.fullmatch(r'p[1-7](c2)?', kort):
        return f'lyft-{NAMN}-{kort}-{a.kalla}' if (DATA / f'lyft-{NAMN}-{kort}-{a.kalla}.json').exists() else None
    if kort.startswith('hem-till-vilan-'):
        fil = f'lyft-{NAMN}-{kort}'
        return fil if (DATA / f'{fil}.json').is_file() else None
    return forvalen().get(kort)


def kallan_av(namn):
    """Källan en giv bär sist i namnet (lyft-vera-p4-frasse: frasse), eller None."""
    m_ = re.fullmatch(r'lyft-[a-z0-9]+-p[1-7](?:c2)?-([a-z]+)', namn or '')
    return m_.group(1) if m_ else None


def giv():
    """Givens rörelse till plats --plats: samlingens förval för platsens första kort, som editorn visar för platsen
    (lyft-<docka>-p4-danilo), eller med --kalla den källans variant; None när dockan inte har någon."""
    return rorelsen(f'p{a.plats}')


def giv_fil():
    return DATA / f'{giv()}.json'


def sekvensen():
    """I en enda film går sista handen direkt hem från platsen om dess svans finns, också efter en enda giv (Jakob 2026-12-05:
    "A1 och sedan går till A2.3 och sedan P4C1 och sedan tillbaka till A1"): kortet ligger då kvar filmen ut, och sista bilden
    är A1 med kortet. Den enda betalda filmen där kortet försvann mitt i (handen över skon igen) fick hans Inte bra, nr 430:
    filmmodellen hittade på kort. Klippen går över skon som förut. En äldre samling kan gå via skon."""
    givar = [f'p{n}' for n in PLATSER]
    hem = 'hem'
    if a.en_film and SAMLING.is_file():
        samling = json.loads(SAMLING.read_text(encoding='utf8'))
        givnamn = rorelsen(givar[-1])
        val = samling.get('svansar', {}).get('kortplatser', {}).get(f'P{PLATSER[-1]}.C1', {}).get(kallan_av(givnamn), {})
        svans = (val.get('vilan') or {}).get('rorelse')
        if svans and val.get('giv') == givnamn and (DATA / f'{svans}.json').is_file():
            hem = svans.removeprefix(f'lyft-{NAMN}-')
    return ['till-skon', *givar, hem]


HANDELSER = ('arrive', 'pull', 'leaves', 'narmast', 'meet', 'vandFran', 'plan', 'framsidan', 'ligger', 'rests', 'vila')   # givens händelser som är rutor (made.times)


def sekvensens_rorelse():
    """Sekvensens rörelser som en enda, satta ihop som editorn spelar dem (dockan/editor/rorelse.ts sekvens): där två möts
    tas nästa rörelses första ruta bort, eftersom den är samma ankare. made.times är givens egna händelser i sekvensens
    rutor, och sekvens.borjar rutan där varje rörelse börjar. Kortet (card) är det som delas ut: i skon på vägen dit, givens
    eget under given, och liggande på sin plats på vägen hem, som i filmen (nästa kort står då i skon, men det lagda är
    det efterarbetet ritar).

    Med flera givar (--plats 4,6) bär varje ruta fortfarande ETT kort i card, det som delas ut just då: första kortet i skon
    på vägen dit, varje givs eget kort under den given (i skon, i handen, på sin plats), och det sist lagda på vägen hem. Det
    läser filmen/efterarbete/lagg-pa-bord.ts och domen/domare/kortet-mot-dockan.ts som förut. Korten som redan ligger står
    för sig i sekvens.lagda, i editorns form (dockan/editor/rorelse.ts Sekvens.lagda): {ruta, plats, kort}, där kortet
    ligger stilla på sin plats från och med rutan `ruta` (nästa givs första egna ruta) till filmens slut. I ruta i ligger
    alltså card och varje sekvens.lagda med ruta <= i på bordet. sekvens.givar säger varje giv: platsen, rörelsen, dess
    första och sista ruta och dess händelser i sekvensens rutor; made.times är den FÖRSTA givens, den som ankarbilderna visar."""
    namn = [rorelsen(k) for k in sekvensen()]
    saknas = [k for k, x in zip(sekvensen(), namn) if not x or not (DATA / f'{x}.json').exists()]
    if saknas:
        sys.exit(f'steg 5: dockan {NAMN} har ingen lyft rörelse för {", ".join(saknas)}' + (f' från {a.kalla.capitalize()}' if a.kalla else '') + ' i samlingen (kör steg 4 först)')
    F, borjar, T, lagt, givar, lagda = [], [], None, None, [], []
    egna_alla = {}
    sista = json.loads((DATA / f'{namn[-1]}.json').read_text(encoding='utf8')).get('made', {}).get('svans', {})
    for kort_namn, x in zip(sekvensen(), namn):
        r = json.loads((DATA / f'{x}.json').read_text(encoding='utf-8'))
        if r['fps'] != FPS:
            sys.exit(f'steg 5: {x} har {r["fps"]} rutor/s, inte {FPS}')
        off = len(F) - 1 if F else 0
        borjar.append(off)
        egna = r.get('made', {}).get('times')   # (en giv: den har sina händelser och sitt eget kort)
        egna_alla = egna or egna_alla
        if sista.get('giv') == x and sista.get('slag') == 'vilan':
            r['frames'] = r['frames'][:sista['ruta'] + 1]   # exakt den skarvruta editorn klipper vid (klippFor)
            egna = {k:v for k,v in egna.items() if k not in HANDELSER or v <= sista['ruta']}
        if egna and lagt:                       # (en giv till: det förra kortet ligger kvar från den här givens första egna ruta)
            lagda.append({'ruta': off + 1, 'plats': givar[-1]['plats'], 'kort': lagt})
        F += [{**f, 'card': lagt} if lagt and not egna else f for f in r['frames'][1 if F else 0:]]
        if egna:   # (given: dess händelser, och kortet som ligger kvar efter den)
            tider = {k: v + off if k in HANDELSER else v for k, v in egna.items()}
            T = T or tider
            lagt = r['frames'][-1]['card']
            givar.append({'plats': int(kort_namn[1:]), 'rorelse': x, 'rutor': [off, off + len(r['frames']) - 1], 'tider': tider})
    if len(givar) == 1:   # (en giv som klipps där handen lämnar kortet: händelserna efter klippet sker i rutan efter dess sista, där
        # svansen tar vid, så att givens sista ruta, A3PnC1, beskrivs med tummen på kortet (fas) som kortets läge säger)
        for k in egna_alla:
            if k in HANDELSER:
                T.setdefault(k, givar[0]['rutor'][1] + 1)
    flera = len(givar) > 1
    return {'om': f'{NAMN}s sekvens från vilan till vilan ({", ".join(namn)}) som en rörelse, satt ihop som editorn spelar den '
                  '(personen/ny_dealer.py --fran-vilan): made.times är givens händelser i sekvensens rutor, och kortet är det som delas ut.'
                  + (f' {len(givar)} givar: card är kortet som delas ut just då, sekvens.lagda korten som redan ligger ({{ruta, plats, kort}}: kortet '
                     'ligger stilla från och med rutan), sekvens.givar varje giv med sina rutor och händelser, och made.times den första givens.' if flera else ''),
            'fps': FPS, 'frameCount': len(F), 'sekvens': {'rorelser': namn, 'borjar': borjar, **({'givar': givar, 'lagda': lagda} if flera else {})},
            'made': {'times': T}, 'frames': F}


def spela_in(bildtakt=None):
    """Givens rörelse (med --fran-vilan hela sekvensen) filmad med editorn i en tagning (dockan/verktyg/titta.ts), och
    filmen i dockan/inspelningar/. Tagningen är beställningens (Jakob 2026-12-03): korten som ett lager (kortlager=1,
    rorelsekatalog.json filmens_kort), så att ett kort finns i filmen från att det delas ut tills handen har nått nästa ankare
    och sedan inte, och inget behöver tvättas bort ur filmen efteråt; med --ankarklipp också slasklådan, tom, som i
    ankarbilderna i personens bibliotek; och de små rörelserna med ett fast frö (LIV), utom med --utan-liv. bildtakt:
    filmens bilder per sekund i stället för rörelsens (titta.ts --bildtakt)."""
    # (farten sätts per del, och både en giv ensam och sekvensens tre rörelser är tre delar i editorn: rorelse.ts delarAv, sekvens)
    r = kor(['node', 'dockan/verktyg/titta.ts', '--docka', NAMN, '--plats', a.plats, *(['--kalla', a.kalla] if a.kalla else []), *(['--sekvens', ','.join(sekvensen())] if a.fran_vilan else []),
             *(['--fart', ','.join(f'{d}:{a.fart:g}' for d in range(len(sekvensen()) if a.fran_vilan else 3))] if SAKTA != 1 else []), '--spela-in', 'hela',
             *(['--bildtakt', bildtakt] if bildtakt else []),
             *(['--liv', 'av'] if a.utan_liv else ['--liv', ','.join(LIV['delar']), '--fro', LIV['fro']]),
             '--kamera', a.kamera, '--utseende', 'nyckel', *(['--rygg', 'rod'] if a.rygg == 'rod' else []),
             '--adress', 'kortlager=1' + (' slask=1' if a.ankarklipp else ''),
             '--utan', 'stol'], fanga=True)   # (stolen tas ur dockans film: dealrarna står, och från sidan fyller den bilden bakom dealern)
    klipp = re.findall(r'(dockan/inspelningar/[^\s]+?\.mp4)', r.stdout.replace('\\', '/'))
    if r.returncode or not klipp:
        sys.exit('steg 5: editorn filmade inte' + (f' i {bildtakt} bilder/s' if bildtakt else ''))
    return CASINO / klipp[-1]


def filma_given():
    """Givens rörelse (med --fran-vilan hela sekvensen från vilan till vilan) filmad med editorn genom den valda kameran
    (--kamera; förval livebordets) i nyckelutseendet, med korten som ett lager (spela_in), flyttad till omgångens mapp; och
    kameran i linsvärlden (kameran: för vilken sida av kortet den ser, och bildens höger och överkant på filten).
    Med --fart spelar dockan varje del i den farten: filmens ruta k × SAKTA är då rörelsens ruta k.
    Med --ankarklipp filmas tagningen två gånger: i rörelsens 30 bilder/s (dockfilmen, ur vilken ankarrutorna tas och som
    steg 7 räknar i) och i filmmodellens 24 (sändfilmen, som referensfilmerna skärs ur; standarden/README.md, Bildtakt,
    filmen: i 30 följde Kling 4 dockan ruta för ruta, och vart fjärde steg blev dubbelt så långt). Ger rörelsen, dockfilmen,
    dess rutor, kameran och sändfilmen (None utan --ankarklipp)."""
    if not giv() or not giv_fil().exists():   # (bara de platser som har en lyft giv i samlingen går att filma)
        finns = sorted(k[1:] for k in forvalen() if re.fullmatch(r'p\d', k) and (DATA / f'{forvalen()[k]}.json').exists())
        sys.exit(f'steg 5: dockan {NAMN} har ingen lyft giv till plats {a.plats}' + (f' från {a.kalla.capitalize()}' if a.kalla else '') + '. Samlingen har givar till plats '
                 f'{", ".join(finns) or "ingen (kör steg 4 först)"}: välj en av dem med --plats')
    rorelse = sekvensens_rorelse() if a.fran_vilan else json.loads(giv_fil().read_text(encoding='utf-8'))
    inspelad = spela_in()
    sand = spela_in(REF_FPS) if a.ankarklipp else None
    UT.mkdir(parents=True, exist_ok=True)
    # (omgångens förra rutor gäller inte längre: stannar steget vid en ruträkning nedan ska steg 6 inte läsa gamla ankare mot den
    # nya rörelsen)
    (UT / 'dockans-rutor.json').unlink(missing_ok=True)
    # Omgången behåller rörelsen den är filmad efter: efterarbetet (steg 7) ritar kortet ur den, också när lyftet har
    # ändrats sedan dess (nionde vändan på händerna började medan fjärde omgångens film låg hos domaren, 2026-11-27).
    if a.fran_vilan:
        (UT / 'rorelse.json').write_text(json.dumps(rorelse, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    else:
        shutil.copyfile(giv_fil(), UT / 'rorelse.json')
    for f in [*UT.glob('dockfilm-*-nyckel.mp4'), *UT.glob(f'dockfilm-*-nyckel-{REF_FPS}.mp4')]:   # (en omkörning av samma omgång: ingen dockfilm från förra körningen står kvar)
        f.unlink()
    # (med flera givar: första givens namn och sedan de andra platserna, dockfilm-lyft-camila-p4-danilo-p6-fran-vilan-nyckel.mp4;
    # en annan kamera än livebordets säger sig sist: …-fran-vilan-plats1-nyckel.mp4; sändfilmen i 24 slutar -nyckel-24.mp4)
    stam = (f'dockfilm-{giv()}{"".join(f"-p{n}" for n in PLATSER[1:])}{"-fran-vilan" if a.fran_vilan else ""}{f"-fart-{round(a.fart * 100)}" if SAKTA != 1 else ""}'
            f'{f"-{a.kamera}" if a.kamera != "spel" else ""}-nyckel')
    dockfilm = UT / f'{stam}.mp4'
    shutil.move(inspelad, dockfilm)   # (vår egen inspelning: flyttas dit den visas, ingen kopia blir kvar i dockan/inspelningar/)
    antal = rakna(dockfilm)
    if antal != (rorelse['frameCount'] - 1) * SAKTA + 1 and (a.fran_vilan or SAKTA != 1):   # (ankarna ligger då inte där de räknas)
        sys.exit(f'steg 5: filmen har {antal} rutor, väntade {(rorelse["frameCount"] - 1) * SAKTA + 1} ({rorelse["frameCount"]} rutor i rörelsen, fart {a.fart:g})')
    if antal != rorelse['frameCount'] and SAKTA == 1:
        print(f'OBS: filmen har {antal} rutor, rörelsen {rorelse["frameCount"]}: rutorna tas ur filmen', flush=True)
    sandfilm = None
    if sand:
        sandfilm = UT / f'{stam}-{REF_FPS}.mp4'
        shutil.move(sand, sandfilm)
        # (samma tagning, rutorna jämnt från första till sista, båda exakta: så många som närmast ger 24 per sekund)
        vantat = sand_rutor(antal)
        if rakna(sandfilm) != vantat:
            sys.exit(f'steg 5: sändfilmen {sandfilm.name} har {rakna(sandfilm)} rutor, väntade {vantat} ({antal} rutor i {FPS} bilder/s)')
    kamera = kameran(a.kamera)
    for f in UT.glob('docka-ruta-*.png'):   # (en omkörning av samma omgång: inga rutor från förra körningen står kvar)
        f.unlink()
    return rorelse, dockfilm, antal, kamera, sandfilm


def sand_rutor(antal):
    """Sändfilmens rutor för en dockfilm med `antal` rutor i 30 bilder/s: samma tagning i 24, jämnt från dess första till dess
    sista ruta (editor.ts spelaIn bildtakt), så många som närmast ger 24 per sekund."""
    return max(1, round((antal - 1) * REF_FPS / FPS)) + 1


def i_sandfilmen(f, antal):
    """Sändfilmens ruta för dockfilmens ruta f (30 bilder/s, `antal` rutor): rutan närmast samma tid. Dockfilmens första och
    sista ruta är sändfilmens första och sista; däremellan högst en halv ruta i 24 bilder/s ifrån (0,02 s)."""
    return round(f * (sand_rutor(antal) - 1) / (antal - 1)) if antal > 1 else 0


def ta_ruta(dockfilm, k):
    """Dockfilmens ruta k som en bild i omgången. En ruta efter filmens slut ger ffmpeg ingen bild, och det slutar ändå
    utan fel: då stannar steget, så att rutornas lista aldrig säger en bild som inte finns."""
    ut = UT / f'docka-ruta-{k:02d}.png'
    ut.unlink(missing_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(dockfilm), '-vf', f'select=eq(n\\,{k})', '-vframes', '1', str(ut)], check=True, **BARN)
    if not ut.is_file():
        sys.exit(f'steg 5: ruta {k} finns inte i dockfilmen {dockfilm.name} ({rakna(dockfilm)} rutor): ffmpeg gav ingen bild')
    return ut


def dockfilmen():
    """Omgångens dockfilm (steg 5), som film B skickar; saknas den stannar steget och säger det."""
    f = next(iter(sorted(UT.glob('dockfilm-*-nyckel.mp4'))), None)
    if f is None:
        sys.exit(f'steg 6: {rel(UT)}/ har ingen dockfilm (dockfilm-…-nyckel.mp4): kör steg 5 först')
    return f


def kortet_i_skon(kort, kamera, dras=False):
    """Kortet i skons mynning i ord för bildmodellen: det står med ryggen utåt, och texten säger ryggen bara där kameran ser
    den (kanten_mot). Från platserna närmast skon ser kameran skon från sidan och kortet på kant, som ett streck.
    dras: fingertopparna drar kortet ur mynningen."""
    visar = ', back up' if kanten_mot(kort, kamera) <= -KANT else ''
    kant = '' if visar else ' Its edge is toward the camera, so only a thin line of it shows, not its back.'
    return (f'The front card slides out of the mouth of the shoe under the fingertips{visar}, along the felt.' if dras else
            f'The front card sits in the mouth of the shoe{visar}.') + kant


def rutans_text(rorelse, t, sist, kamera):
    """Vad dockan gör i ruta t och var kortet är, i ord för bildmodellen, ur rörelsens tider och tal."""
    T = rorelse['made']['times']
    kort, hog = kortets_lage(rorelse['frames'][t], kamera)
    if t < T['leaves']:   # (kortet i skon: dess lutning är skons)
        kort = kortet_i_skon(rorelse['frames'][t]['card'], kamera, dras=t >= T['pull'])
    return {'text': fas(t, T, a.plats, sist, rorelse['frames'][t]['card']), 'kortet': kort, 'kortets_hogsta_horn_m': round(hog, 4),
            'kortet_syns': round(kanten_mot(rorelse['frames'][t]['card'], kamera), 2)}


def dockans_marke(rorelser):
    """Dockan som en omgång filmar den: modellens och de spelade rörelsefilernas sha256. Steg 5 skriver det i omgången
    (dockans-rutor.json dockan), och steg 6 för sig prövar det, så att inga anrop skrivs med en referensfilm och ankarrutor av
    en docka som sedan har byggts om (en annan hand, en rättad rörelse): bilderna i biblioteket jämförs mot omgångens rutor,
    inte mot dockan i dag."""
    filer = [MODELL, *(CASINO / 'dockan' / 'rorelser' / f'{r}.json' for r in rorelser)]
    return {rel(f): filens_sha256(f) if f.is_file() else None for f in filer}


def dockan_som_filmad(R):
    """Stannar när dockan har ändrats sedan omgången filmades (dockans_marke). En omgång från före märket prövas inte."""
    if 5 in KOR or not R.get('dockan'):
        return
    nu = dockans_marke([Path(f).stem for f in R['dockan'] if f != rel(MODELL)])
    andrade = [f for f, m in R['dockan'].items() if nu.get(f) != m]
    if andrade:
        sys.exit(f'steg 6: dockan har ändrats sedan omgången i {rel(UT)} filmades ({", ".join(Path(f).name for f in andrade[:4])}'
                 f'{" med flera" if len(andrade) > 4 else ""}): kör steg 5 igen (--steg 5-6), så att referensfilmen och ankarrutorna visar dockan som den är')


def steg_film():
    kroppen_provad()
    rorelse, dockfilm, antal, kamera, _ = filma_given()
    n, T = rorelse['frameCount'], rorelse['made']['times']
    valda = rutorna(rorelse, antal, kamera)
    bilder = []
    for k in valda:
        ut = ta_ruta(dockfilm, k)
        bilder.append({'fil': ut.name, 'ruta': k, **rutans_text(rorelse, min(k, n - 1), k == valda[-1], kamera)})
    (UT / 'dockans-rutor.json').write_text(json.dumps({
        'om': f'Rutor ur {NAMN}s giv till plats {a.plats} (dockan/rorelser/{giv()}.json, {n} rutor, {n / FPS:.1f} s vid {FPS} rutor/s), '
              f'genom livebordets kamera i editorns nyckelutseende (grön bakgrund, grönt bord utan tryck, gul kortrygg; kortets framsida vit), '
              f'1728 x 972, ur dockfilmen {dockfilm.name} (personen/ny_dealer.py steg 5). Rutorna efter rörelsens egna händelser (made.times), '
              f'aldrig två där dockan står i samma ställning: {", ".join(map(str, valda))}. Texten säger vad dockan gör, ur händelserna, och var kortet är, ur '
              f'dockans egna tal (rörelsens card: höjden över filten, lutningen och sidan mot kameran).',
        'giv': giv(), 'dockan': dockans_marke([giv()]), 'rutor': antal, 'fps': FPS, 'liv': None if a.utan_liv else LIV, 'tider': T, 'kortrygg': {'nyckel': 'gul', 'vanlig': 'röd'}, 'bilder': bilder}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'dockfilmen {rel(dockfilm)} ({antal} rutor), rutorna {valda}', flush=True)


# ------------------------------------------------------------------------------------------------ 6 anrop

JAMFORT = {}   # dockans första och sista ruta mot förra omgångens: vad jämförelsen fann


def samma_ruta(b, i):
    """Dockans ruta b i den här omgången mot samma ruta i förra omgången (i: 0 den första, -1 den sista), bild mot bild:
    bildpunkterna som skiljer mer än 24 av 255 i någon färg, och var. Samma inom någon bildpunkt när färre än 0,05 % av
    bilden skiljer (en kant som flyttats en bildpunkt ger några hundra)."""
    import numpy as np
    import cv2
    vad = 'första rutan' if i == 0 else 'sista rutan'
    fore_fil = FORRA / 'dockans-rutor.json'
    if not fore_fil.exists():
        JAMFORT[vad] = 'ingen förra omgång'
        return False
    if omgangens_kamera(FORRA) != a.kamera:   # (en annan kameras bild är en annan vy, också om rutorna skulle råka jämföras lika)
        JAMFORT[vad] = f'förra omgången är filmad genom {kamerans_ord(omgangens_kamera(FORRA))}: dess bilder är en annan kameras'
        return False
    fore = json.loads(fore_fil.read_text(encoding='utf-8'))['bilder'][i]
    return samma_bild(UT / b['fil'], FORRA / fore['fil'], vad, f'ruta {b["ruta"]} mot förra omgångens ruta {fore["ruta"]}')


BAND = 7   # bildpunkter: en skillnad smalare än så är en kant som flyttats lite, inte en annan ställning (jamfor_bilder)


def jamfor_bilder(ny, gammal):
    """Två av dockans rutor bild mot bild: bildpunkterna som skiljer mer än 24 av 255 i någon färg, och av dem de som ligger
    i band bredare än BAND bildpunkter (en morfologisk öppning tar bort de smalare). Samma ställning när färre än 0,05 % av
    bilden är kvar. Mätt på Viktors tagning 2026-12-03 genom livebordets kamera: en hand som flyttats 5 mm ger 1 454 kvar,
    2 mm ger 0, och skons kanter som flyttats några bildpunkter sedan hans ankarbilder gjordes (samma ställning i övrigt)
    0–66; utan öppningen var alla de över gränsen. Ger (samma, i ord)."""
    import numpy as np
    import cv2
    x, y = cv2.imread(str(ny)), cv2.imread(str(gammal))
    if x is None or y is None or x.shape != y.shape:
        return False, 'går inte att jämföra (saknas eller olika stora)'
    skiljer = (np.abs(x.astype(np.int16) - y.astype(np.int16)).max(axis=2) > 24).astype(np.uint8)
    kvar = cv2.morphologyEx(skiljer, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (BAND, BAND)))
    antal, breda = int(skiljer.sum()), int(kvar.sum())
    if breda:
        yy, xx = np.nonzero(kvar)
        dar = f'inom x {xx.min()}–{xx.max()}, y {yy.min()}–{yy.max()}'
    return breda < 0.0005 * skiljer.size, (f'{antal} bildpunkter av {skiljer.size} skiljer, {breda} i band bredare än {BAND} bildpunkter'
                                           + (f' ({dar})' if breda else ''))


def samma_bild(ny, gammal, vad, om):
    """Två av dockans rutor bild mot bild (jamfor_bilder), och vad jämförelsen fann i JAMFORT[vad]."""
    samma, sagt = jamfor_bilder(ny, gammal)
    JAMFORT[vad] = f'{om}: {sagt}' + ('' if sagt.startswith('går inte') else ': samma, bilden ur förra omgången används' if samma else ': inte samma, en ny bild behövs')
    return samma


def steg_anrop():
    if 5 not in KOR:
        kroppen_provad()
    p = json.loads(PFIL.read_text(encoding='utf-8'))
    rutor = json.loads((UT / 'dockans-rutor.json').read_text(encoding='utf-8'))
    if rutor.get('lage') == 'ankarklipp':   # (innan något rörs: annars togs omgångens anrop bort och andra skrevs ur ankarrutorna)
        sys.exit(f'steg 6: omgången i {rel(UT)} är gjord med --ankarklipp: kör steg 6 med --ankarklipp')
    dockan_som_filmad(rutor)
    T, n, bilder = rutor['tider'], rutor['rutor'], rutor['bilder']
    utseende = p.get('utseende') or 'the same face, age, hair and clothes as in those images'
    A = i_mappen(UT, 'anrop')   # (på verklig plats i omgången: förra körningens anrop tas bort här)
    A.mkdir(parents=True, exist_ok=True)
    ut = lambda namn: f'$file:{rel(UT / "ut" / namn)}'
    fil = lambda b: f'$file:{rel(UT / b["fil"])}'
    in_ = lambda sort: f'$file:{rel(bilden(sort))}'   # (personens standardbild, den mätningen läste)
    vad = (f'En ny dealer ur bilder: {NAMN.capitalize()} (personen/bilder/{p["person"]}), dockan grunddockan skalad efter personen '
           f'(personen/ny_dealer.py), gör given till plats {a.plats} ({giv()}) vid livebordet i nyckelfärgerna.')
    # Från och med att kortet ligger plant (plan) görs bilden som en ändring av SISTA bilden, så att kortet är samma
    # bildpunkter i varje bild efter landningen (första filmen av en persons giv: kortet sköts 18 bildpunkter och vreds 3,5
    # grader efter landningen, där bilderna hade det på lite olika ställen); före det som en ändring av startbilden.
    kort_ligger = lambda b: b['ruta'] >= T['plan']
    forsta, sista, mellan = bilder[0], bilder[-1], bilder[1:-1]
    # En ny omgång (--omgang) tar start- och sista bilden ur den förra om dockans första och sista ruta är desamma inom
    # någon bildpunkt: då är de redan gjorda och betalda.
    # Var för sig: är bara sista rutan ny (kortet har landat på ett nytt ställe) görs bara sista bilden om, som en ändring av
    # förra omgångens startbild.
    finns = lambda *f: all((FORRA / 'ut' / x).exists() for x in f)
    ater_start = bool(a.omgang) and samma_ruta(forsta, 0) and finns('start.png', 'k-start.png')
    ater_sista = bool(a.omgang) and samma_ruta(sista, -1) and finns('sista.png', 'k-sista.png')
    bas = {'start': FORRA / 'ut' if ater_start else UT / 'ut', 'sista': FORRA / 'ut' if ater_sista else UT / 'ut'}
    ut_bas = lambda namn: f'$file:{rel(bas["sista" if "sista" in namn else "start"] / namn)}'
    gemensamt = ('Everything else stays exactly as in the first image: his face, hair and shirt, the clear card shoe at the same '
                 'place, size and angle with the yellow deck in it, the small clear plate in front of the shoe, the flat green background and the plain '
                 'green table with no print and no texture; only soft natural shadows of his arms and hands on the table. The same framing and camera; a photograph.')
    anrop = {}
    anrop['start'] = {'name': f'{NAMN}-ny-dealer-{OMG}start', 'what': f'{vad} Startbilden: dockans första ruta omgjord till personen (GPT Image 2.6 Sunburst, rutan och hans tre bilder). {forsta["text"]}',
                      'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('start'),
                      'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                               'promptText': ('The first image is a 3D render of a white, bald mannequin as a blackjack dealer behind a half-round table, seen from the '
                                              'players\' side, from the front and from well above, so that he is in the upper half of the picture and the table fills the '
                                              'lower half. Everything around him is plain green for chroma keying: a flat green background and a smooth green table with a '
                                              f'padded green rail. Replace the mannequin with the real man shown in the second, third and fourth images: {utseende}, a calm, '
                                              'neutral expression. Keep everything else exactly as in the first image: the same camera, framing and perspective, his head at the '
                                              'same height and the same size in the picture, and the same body pose. His head is bowed toward the table exactly as the '
                                              'mannequin\'s, and his eyes look down at the table in front of him, not at the camera. '
                                              f'{forsta["text"]} Both elbows are bent as the mannequin\'s, and every finger is in the same position as the mannequin\'s. The '
                                              'table stays exactly as it is, at the same pixels: plain, even green with no print, no lines and no texture, and the background '
                                              'stays the same flat, even green. The clear plastic card shoe at the right of the picture stays exactly as it is, the same place, '
                                              'size and angle, holding the yellow deck, with the front card showing its yellow back in the mouth of the shoe, and the small clear '
                                              'plate lies on the felt in front of the shoe as in the first image. Behind him there is only the flat green background. A photorealistic '
                                              'photograph of the man: natural skin, natural hands with five fingers, no ring, no watch, soft even light from above, and only soft '
                                              'natural shadows of his arms and hands on the green table. Do not add, remove or move any object, and no card lies on the felt.'),
                               'referenceImages': [{'uri': fil(forsta), 'tag': 'scene'}, {'uri': in_('portratt'), 'tag': 'face'},
                                                   {'uri': in_('halvfigur'), 'tag': 'half'}, {'uri': in_('helfigur'), 'tag': 'full'}]}}
    anrop['sista'] = {'name': f'{NAMN}-ny-dealer-{OMG}sista', 'what': f'{vad} Sista bilden: startbilden med kortet liggande på plats {a.plats}, framsidan upp, där dockans kort ligger i givens sista ruta ({sista["ruta"]}).',
                      'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'),
                      'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                               'promptText': ('Edit the first image: a photograph of a casino dealer at a green-screen table, seen from the front and from well above. '
                                              'His left hand (on the right of the picture) is at the mouth of a clear card shoe with its fingertips on the front card, and his '
                                              'right hand (on the left of the picture) rests flat on the table in front of him. No card lies on the table. Add one playing card '
                                              'lying flat on the table, face up, exactly where the card lies in the second image: the same place, size and angle in the picture. '
                                              'The card has a plain white face with a thin cyan border and a small magenta mark in one corner. The second image is a white 3D '
                                              'mannequin at the same table, seen from exactly the same camera; take only the card\'s place, size, angle and look from it. Change '
                                              'nothing else: his pose, his head, his face, hair and shirt, both hands, the clear card shoe with the yellow deck and the front card '
                                              'showing its yellow back, the small clear plate, the flat green background and the plain green table all stay '
                                              'exactly as in the first image, at the same pixels. No other card appears, and there is only a thin soft shadow under the card\'s edge. '
                                              'The same framing and camera; a photograph.'),
                               'referenceImages': [{'uri': ut_bas('start.png'), 'tag': 'edit'}, {'uri': fil(sista), 'tag': 'pose'}]}}
    if ater_start:   # (gjorda i förra omgången: inga nya anrop)
        del anrop['start']
    if ater_sista:
        del anrop['sista']
    for b in mellan:
        grund = 'sista.png' if kort_ligger(b) else 'start.png'
        lage = ('His left hand (on the right of the picture) is at the mouth of a clear card shoe with its fingertips on the front card, and his right hand (on the '
                'left of the picture) rests flat on the table in front of him. ' + (f'One card lies face up at seat {a.plats}.' if kort_ligger(b) else 'No card lies on the table.'))
        if kort_ligger(b):
            kortet = (f' The card lying face up at seat {a.plats} stays exactly as it is in the first image, at the same pixels, the same place, size and angle: '
                      f'it does not move, slide or turn; only his hand moves. {b["kortet"]}')
        elif b['ruta'] < T['leaves']:
            kortet = ''
        else:
            kortet = (f' The card in his hands is at the place, size and angle of the mannequin\'s card. {b["kortet"]} Its back is solid yellow with a thin cyan '
                      'border and a small magenta mark, and its face is plain white with a thin cyan border and a small magenta mark.')
        anrop[f'mellan-{b["ruta"]:02d}'] = {
            'name': f'{NAMN}-ny-dealer-{OMG}mellan-{b["ruta"]:02d}', 'what': f'{vad} Mellanbild, dockans ruta {b["ruta"]} av {n}: {b["text"]}',
            'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'),
            'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                     'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen from the front and from well above. {lage} '
                                    'The second image is a white 3D mannequin at the same table, seen from exactly the same camera at this very moment; it only shows the '
                                    'pose. Move only his arms, hands and head so that they match the mannequin\'s: the same arm, hand and finger positions and the same bow '
                                    f'of the head, at the same places in the picture. {b["text"]}{kortet} Take nothing else from the second image: not its white skin, its '
                                    f'bald head or its face. {gemensamt}'),
                     'referenceImages': [{'uri': ut_bas(grund), 'tag': 'edit'}, {'uri': fil(b), 'tag': 'pose'}]}}
    sek = n / FPS
    anrop['film-a-kling4'] = {
        'name': f'{NAMN}-ny-dealer-{OMG}a-kling4', 'what': f'{vad} Film A: Kling 4, 1080p, 3 s: första bild, {len(mellan)} mellanbilder (dockans ruta {", ".join(str(b["ruta"]) for b in mellan)} av {n}, valda efter rörelsens händelser) och sista bild. Ingen referensfilm.',
        'endpoint': '/v1/image_to_video', 'expectCredits': kostnad('kling4_3s_1080p'),
        'body': {'model': 'kling_4', 'promptImage': [{'uri': ut_bas('k-start.png'), 'position': 'first'}, *[{'uri': ut(f'k-{b["ruta"]:02d}.png'), 'position': 'middle'} for b in mellan],
                                                      {'uri': ut_bas('k-sista.png'), 'position': 'last'}],
                 'promptText': (f'Locked camera, one continuous shot. The man in the first frame deals one card from the shoe to seat {a.plats}, where the last frame shows it '
                                'lying. The middle frames show the movement on the way, in order: his hands pass through each of them in one continuous motion, without '
                                'stopping. He moves like a practised dealer, with soft, relaxed arms and hands. His left hand at the mouth of the shoe draws the front card '
                                'out flat under its fingertips, back up, and slides it across the felt to a point in front of him, where it stands the card up on its long '
                                'edge. His right hand comes in and takes the card, and his left hand lets go and returns to rest at the mouth of the shoe. His right hand '
                                'carries the card forward low over the felt, under the hand, never lifting it high in the air, and lays it down onto its place, face up, '
                                'under the hand. From the moment it lands the card lies completely still at exactly that place and angle, as the last frame shows it; it '
                                'is not pushed or turned. Then the hand lets go, and his right hand glides back '
                                'low over the felt and rests on the felt in front of him, as in the first frame. The card keeps its size all the way; its back is solid yellow with a '
                                'thin cyan border, and its face is white with a thin cyan border and a small magenta mark in one corner, as the last frame shows it. A yellow '
                                'card shows in the mouth of the shoe all the time. The background and the table are plain, even green. His head stays bowed toward the table '
                                'and his eyes follow the card; he does not look up at the camera. No text, no music, no speech.'),
                 'duration': 3, 'ratio': 'auto_1080p'},
        'efter': 'k-*.png är bilderna i ut/ skalade till 1728 x 972 (som elfte provet); filmen sträcks till dockans längd med setpts efteråt'}
    aleph = anropets_pris({'model': 'aleph2', 'videoUri': ''}, in_s=round(sek, 3)) if a.aleph else 0
    # Film B bara med --aleph: i den första filmen av en persons giv försvann kortet när det stod på kant mot kameran i bytet,
    # och ansiktet blev yngre mot slutet (domaren 2026-11-27: Inte bra)
    if a.aleph: anrop['film-b-aleph2'] = {
        'name': f'{NAMN}-ny-dealer-{OMG}b-aleph2', 'what': f'{vad} Film B: Aleph 2 över dockfilmen i nyckelutseendet ({n} rutor, {sek:.1f} s), med startbilden som styrbild vid sekund 0 (receptet från tionde provet).',
        'endpoint': '/v1/video_to_video', 'expectCredits': aleph, 'inputSeconds': round(sek, 3),
        'body': {'model': 'aleph2', 'videoUri': f'$file:{rel(dockfilmen())}',
                 'promptText': ('Turn the white mannequin into the real man in the reference picture, with the same face, hair and shirt all through the film. Keep the '
                                'mannequin\'s movement exactly, frame by frame: the hands, the fingers, the head and the card. The background and the table stay plain, even '
                                'green with no print; the card shoe, the yellow deck and the clear plate stay as they are. The card\'s back is solid yellow with a thin cyan '
                                'border, its face plain white with a thin cyan border and a small magenta mark; it is not a printed playing card. Natural skin and natural '
                                'hands with five fingers; a photograph.'),
                 'keyframes': [{'uri': ut_bas('start.png'), 'seconds': 0}]},
        'kostnad': f'per påbörjad sekund av infilmen ({sek:.2f} s), med ett minsta pris: pristabellen i {rel(PRISFIL)}'}
    for f in A.glob('*.json'):   # (en omkörning: inget anrop från förra körningen av samma omgång står kvar)
        f.unlink()
    for namn, kropp in anrop.items():
        skriv_anrop(A / f'{namn}.json', kropp, p.get('utseende'))
    bildkostnad =(0 if ater_start else kostnad('start')) + (0 if ater_sista else kostnad('andring')) + kostnad('andring') * len(mellan)
    summa = {'stillbilder': bildkostnad, 'A_kling4': kostnad('kling4_3s_1080p'), 'A_alla': bildkostnad + kostnad('kling4_3s_1080p'),
             **({'B_aleph2': aleph, 'B_alla': (0 if ater_start else kostnad('start')) + aleph, 'bada': bildkostnad + kostnad('kling4_3s_1080p') + aleph} if a.aleph else {})}
    jamfort = {k: v for k, v in JAMFORT.items()}
    tagna = [n for n, j in (('start', ater_start), ('sista', ater_sista)) if j]
    (A / 'kostnad.json').write_text(json.dumps({'krediter': summa, 'om': (f'Runways krediter (0,01 dollar styck). Stillbilderna: '
                                               + (f'{" och ".join(tagna)} ur förra omgången ({rel(FORRA / "ut")}: dockans ruta är densamma), ' if tagna else '')
                                               + ('' if ater_start else f'start {kostnad("start")}, ') + ('' if ater_sista else f'sista {kostnad("andring")}, ')
                                               + f'{len(mellan)} mellanbilder {kostnad("andring")} styck. Kling 4 3 s 1080p {kostnad("kling4_3s_1080p")} '
                                               f'(listpriset; Runway kan dra mindre, aldrig mer).' + (f' Aleph 2 {aleph}; B behöver bara startbilden.' if a.aleph else '')),
                                               'forra_omgangen': ({'mapp': rel(FORRA), **jamfort} if jamfort else None),
                                               'ordning': [*([] if ater_start else ['start']), *([] if ater_sista else ['sista']), *[f'mellan-{b["ruta"]:02d}' for b in mellan],
                                                           'film-a-kling4', *(['film-b-aleph2'] if a.aleph else [])],
                                               'lagg': f'node filmen/runway-api.ts place <anrop.json> från repots rot (inom fullmakten i filmen/fullmakt.json), i ordningen ovan: '
                                                       f'varje bild sparas i {rel(UT / "ut")}/ med det namn nästa anrop väntar sig (start.png, sista.png, mellan-NN.png), och för film A '
                                                       f'skalade till 1728 x 972 som k-NN.png, k-start.png och k-sista.png'
                                                       + (f' ({", ".join(f"{n}.png och k-{n}.png" for n in tagna)} finns redan i {rel(FORRA / "ut")}/)' if tagna else '') + ' (som elfte provet)'},
                                              ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'anropen i {rel(A)}: stillbilderna {bildkostnad}, A Kling 4 {kostnad("kling4_3s_1080p")}, A med bilderna {summa["A_alla"]} krediter'
          + (f'; B Aleph 2 {aleph}, båda {summa["bada"]}' if a.aleph else '') + (f'; {" och ".join(tagna)} ur förra omgången' if tagna else ''), flush=True)
    for vad, j in JAMFORT.items():
        print(f'  {vad}: {j}', flush=True)


# ------------------------------------------------------------------------------------------------ 5-7 ankarklipp

# Given som tre klipp mellan rörelseschemats ankare (dockan/rorelsekatalog.json), --ankarklipp. Jakob dömde den första
# personens filmer Inte bra 2026-11-27 ("Tempot är konstigt", "Fingrarna når inte kortet"): händerna var filmmodellens egen rörelse
# mellan stillbilderna och takten trycktes in efteråt. Här är varje klipp Kling 4 med två ankarbilder som första och sista
# bild och dockans film av samma steg som referensfilm, så att takten och rörelsen kommer ur dockan redan när filmen görs,
# och ansiktet och händerna ur bilderna; klippen går ihop i ankarbilderna. Ankarbilderna görs en gång per person och kamera.
REF_MINST = 3.0   # s: Kling 4 tar en referensfilm på 3–31 s, 24–60 bilder/s, minst 700 bildpunkter per sida (assets/inputs.md 2026-11-27)
KLIPP_S = 3       # s: klippets längd, lika med referensfilmens, så att klippet följer den i tiden
FILM_HOGST = 30   # s: Kling 4 tar duration 3–30 och referensfilmer på tillsammans högst 30 s (Runways api.md, läst 2026-11-29)


def kling_med_ref(s_ut, s_in):
    """Kling 4 i kommandots upplösning (--upplosning) med en referensfilm på s_in sekunder, ur pristabellen (anropets_pris): listpriset per sekund ut plus
    per sekund av det längre av infilm och utfilm."""
    return anropets_pris({**KLING_VAL, 'duration': s_ut, 'referenceVideos': [None]}, in_s=s_in)


TOM = {'paFilten': [], 'iHanden': 0, 'iSlasken': 0}   # bordet utan kort (filmregistrets bord): så ser det ut i ett ankare utan kort


def slappruta(rorelse, giv0):
    """Rutan för A3PnC1 i rörelsens rutor: där högern lämnar kortet på sin plats, som samlingen säger den (samlingens svansar,
    rutan där svansarna tar vid: dockval.ts slapprutor), alltså där editorn klipper given när en svans följer och där
    ankarbilderna i personens bibliotek är gjorda. giv0 är givens första ruta i rörelsen. Utan den i samlingen rutan där
    kortet ligger (made.times.ligger)."""
    givnamn = rorelse.get('sekvens', {}).get('rorelser', [None, None])[1] if a.fran_vilan else giv()
    rad = ((json.loads(SAMLING.read_text(encoding='utf-8')).get('svansar') or {}).get('kortplatser', {}).get(f'P{a.plats}.C1', {}).get(kallan_av(givnamn) or '', {})
           if SAMLING.exists() else {})
    return giv0 + rad['ruta'] if rad.get('giv') == givnamn and isinstance(rad.get('ruta'), int) else rorelse['made']['times']['ligger']


def ankarna(rorelse):
    """Ankarna i tagningen, där klippen börjar och slutar och där ankarbilderna tas, i givens rutor: A2.3 (redo vid skon, givens
    första ruta), A2M (handbytet, made.times.meet) och A3PnC1 (kortet har landat och handen lämnar det, slappruta). Med
    --fran-vilan dessutom A1 (sekvensens första ruta) före, och vilan igen efter (dess sista). Rutan är rörelsens; bilden
    varje ankare görs till heter `ut`, `schema` är ankarets namn i rörelseschemat och `bord` vad som ligger på bordet där i
    tagningen (filmregistrets bord), som ankarbilden ur personens bibliotek ska ha.
    Korten är ett lager i tagningen (spela_in, kortlager): ett kort finns från att det delas ut tills handen har nått nästa
    ankare. Ankarbilderna har därför inga liggande kort, utom det kort som just har landat (A3PnC1), och tjänar i varje
    sekvens som går genom ankaret (Jakob 2026-12-03). Två ankare är givens sista ruta, där kortet ännu ligger kvar: A2.3 med
    kortet (en giv ensam, utan --fran-vilan; tagningen slutar där) och A1 med kortet (flera givar där handen går direkt
    hem från sista platsen: svansen bär det sista kortet hem till vilan). Från vilan med en giv går handen hem över skon,
    kortet är borta när den är där, och vilan igen är samma ankarbild som vilan i början (A1 igen).
    Med flera givar är givens ankare den FÖRSTA givens (filmen med två givar som fick 5/5 hade just dem som mellanbilder)."""
    T, n = rorelse['made']['times'], rorelse['frameCount']
    a3 = f'A3P{a.plats}C1'
    giv0 = rorelse['sekvens']['borjar'][1] if a.fran_vilan else 0
    kort = {**TOM, 'paFilten': [f'P{a.plats}.C1']}
    ank = [{'ankare': 'A2.3', 'schema': 'A2.3', 'ruta': giv0, 'ut': 'start.png', 'bord': TOM},
           {'ankare': 'A2M', 'schema': 'A2M', 'ruta': T['meet'], 'ut': 'a2m.png', 'bord': {**TOM, 'iHanden': 1}},
           {'ankare': a3, 'schema': a3, 'ruta': slappruta(rorelse, giv0), 'ut': f'{a3.lower()}.png', 'bord': kort}]
    if not a.fran_vilan:
        return [*ank, {'ankare': 'A2.3 med kortet', 'schema': 'A2.3', 'ruta': n - 1, 'ut': 'sista.png', 'bord': kort}]
    givar = rorelse['sekvens'].get('givar', [])
    hem = ({'ankare': 'A1 med kortet', 'schema': 'A1', 'ruta': n - 1, 'ut': 'a1-kort.png', 'bord': {**TOM, 'paFilten': [f'P{givar[-1]["plats"] if givar else a.plats}.C1']}}
           if direkt_hem(rorelse) else {'ankare': 'A1 igen', 'schema': 'A1', 'ruta': n - 1, 'ut': 'a1-igen.png', 'bord': TOM})
    return [{'ankare': 'A1', 'schema': 'A1', 'ruta': 0, 'ut': 'a1.png', 'bord': TOM}, *ank, hem]


def direkt_hem(rorelse):
    """Går sekvensen direkt hem till vilan från sista kortplatsen (svansen hem-till-vilan), och inte över skon."""
    return 'hem-till-vilan-' in rorelse.get('sekvens', {}).get('rorelser', [''])[-1]


# Vad varje klipp gör, i ord för filmmodellen: namnet, ankaret det börjar och slutar i (A3: A3PnC1) och texten. {bytet}:
# hur kortet står i handbytet, ur rörelsens tal (kortets_form och kortets_sida i ankarrutan A2M), så att texten säger samma
# sak som ankarbilden och referensfilmen. {buret}: hur kortet bärs till platsen (BURET): att det är dolt under handen är
# sett genom livebordets kamera, snett uppifrån och framifrån; från en annan plats sägs bara det som gäller från varje håll.
BURET = {True: 'low and hidden under the closed hand', False: 'low under the half-closed hand'}   # genom livebordets kamera, och genom en annan
# (från en annan plats syns att handen är halvsluten med böjda fingrar, som ankarbildens text säger: granskaren 2026-11-30)
STEGEN = (('skon-till-bytet', 'A2.3', 'A2M', 'From the ready position at the shoe to the handover: his left hand draws the front card out of the shoe, back up, '
                                              'slides it flat over the felt toward the middle in front of him and {bytet}, '
                                              'while his right hand waits on the felt and then comes in to the card.'),
          ('bytet-till-platsen', 'A2M', 'A3', 'From the handover to the card lying at its place: his right hand takes the card, carries it {buret}, '
                                               'turns it over under the hand and lays it down face up at its place, holding it with the thumb; his left '
                                               'hand goes back to the shoe.'),
          ('handen-hem', 'A3', 'A2.3 med kortet', 'From the card lying at its place to the ready position at the shoe: his right hand lets go of the card and goes back low over '
                                                  'the felt to rest in front of him, and the card stays exactly where it lies.'))
# Vilan: ställningen i A1 i ord för bildmodellen (rorelsekatalog.json A1: båda händerna vilar på filten framför dealern,
# blicken mot kameran), och de två stegen mellan vilan och skon (--fran-vilan). De delar inget kort ut, så de säger själva
# vad huvudet gör (`huvud`) och vad som syns av korten (`kortet`), i stället för givens meningar om kortet som följs med
# blicken: texten säger bara det som syns i klippet (att ett kort står i skons mynning säger klippets text för varje steg). {plats}: kortplatsen.
# {blick}, {blick_kort}: vart blicken går i vilan sedd från den valda kameran (blicken, blick_i_ord): in i livebordets
# kamera, och förbi en annan plats kamera.
# Händerna i vilan är vilan B (Jakob 2026-11-30; VILAN i dockan/verktyg/lyft-till-docka.ts: handlederna 19 cm från
# kroppens mitt åt var sida och underarmarna an mot bordets kant), sagt på ett ställe för ankarbilden och vägen hem: isär.
VILANS_HANDER = ('both hands lie flat and still on the felt in front of him, about a shoulder width apart, each in front of its own side of the '
                 'body, with the forearms resting on the straight edge of the table in front of his body and the fingers a little spread')
HANDERNA_HEM = ('his left hand leaves the mouth of the card shoe without a card and comes back to lie flat on the felt in front of the left side of '
                'his body, his right hand glides back low over the felt to lie flat in front of the right side of his body, about a shoulder width '
                'from the left, and he straightens up again')
VILAN = 'At rest, upright: ' + VILANS_HANDER + ', and neither hand is at the card shoe. The head is raised, and the eyes look {blick}.'
UR_VILAN = ('vilan-till-skon', 'A1', 'A2.3',
            'From rest to the ready position at the shoe: he leans a little forward, his left hand lifts from the felt and goes to the mouth '
            'of the card shoe, where it comes to rest with its fingertips on the front card, and his right hand glides low over the felt, '
            'forward and in toward the middle, and rests on its fingertips in front of him.',
            {'huvud': 'He starts looking {blick_kort}, lowers his head toward the table as the reference video does, and ends with his head '
                      'bowed and his eyes on the card at the mouth of the shoe, as the last frame shows him.',
             'kortet': 'No card is drawn, and no card lies on the table.'})
# Från kortet på platsen hem till vilan, över skon, i ett klipp: kortet finns i tagningen tills händerna är redo vid skon
# igen, högern vilande på filten framför honom (nästa ankare, A2.3), och sedan inte (korten är ett lager, spela_in), så klippet slutar i vilan på tom filt, samma
# ankarbild som vilan i början. Skon är inget klippgränsankare här: där skulle bilden ha kortet kvar och klippet efter inte.
PLATSEN_TILL_VILAN = ('platsen-till-vilan', 'A3', 'A1 igen',
                      'From the card lying at its place back to rest: his right hand lets go of the card and goes back low over the felt to rest '
                      'in front of him, and then ' + HANDERNA_HEM + '.',
                      {'huvud': 'His eyes follow his right hand back from the card; then he raises his head as the reference video does, and ends looking {blick}, '
                                'as the last frame shows him.',
                       'kortet': 'The card he has just laid lies face up at seat {plats}, untouched, until his right hand has come back from it to rest in '
                                 'front of him; from then on no card lies on the table, exactly as in the reference video and the last frame. No card is drawn, '
                                 'and no other card, sheet or object ever appears on the table.'})

# En enda film med en giv, där handen går direkt hem från kortet (sekvensen): kortet ligger kvar filmen ut, och sista
# bilden är A1 med kortet.
PLATSEN_DIREKT_TILL_VILAN = (*PLATSEN_TILL_VILAN[:2], 'A1 med kortet', PLATSEN_TILL_VILAN[3],
                             {'huvud': PLATSEN_TILL_VILAN[4]['huvud'],
                              'kortet': 'The card he has just laid lies face up at seat {plats}, untouched and exactly where it landed, for the whole rest of '
                                        'the video, exactly as in the reference video and the last frame. It is the only card on the table. No card is '
                                        'drawn, and no other card, sheet or object ever appears on the table.'})

# En film med flera givar (--plats 4,6): stegen i ord som i de två anrop som lades 2026-11-30 (två givar, Jakobs 5/5, och
# första kortet till alla sju platser): vägen ur vilan, första given i en mening, de andra givarna som "på samma sätt"
# (texten säger bara det som syns, och var varje kort landar säger referensfilmen), och vägen hem.
FORSTA_GIVEN = ('Then he deals the first card: his left hand draws the front card out of the shoe, back up, slides it flat over the felt toward the '
                'middle in front of him and {bytet}, while his right hand comes in to the card; his right hand takes the card, carries it {buret}, '
                'turns it over under the hand and lays it down face up at its place, holding it with the thumb, while '
                'his left hand goes back to the shoe; then his right hand lets go of the card and goes back low over the felt to rest in front of him.')
HEM_OVER_SKON = 'Then back to rest: ' + HANDERNA_HEM + '.'


def de_andra_givarna(platser):
    """Givarna efter den första, i ord för filmmodellen: en till som "a second card", flera som "six more cards", med åt
    vilket håll korten läggs när platserna går åt ett håll (plats 1 är närmast skon)."""
    fler = len(platser) - 1
    if fler == 1:
        return ('Then he deals a second card in exactly the same way, to a second place on the table, exactly where the second card lands in the '
                'reference video, and his right hand goes back low over the felt to rest in front of him.')
    par = list(zip(platser, platser[1:]))
    hall = ('the first card lies nearest the card shoe, and each next card a place further away from the shoe, in an arc across the table, ' if platser == list(range(1, len(platser) + 1)) else
            'each next card lies further away from the card shoe than the one before, ' if all(y > x for x, y in par) else
            'each next card lies nearer the card shoe than the one before, ' if all(y < x for x, y in par) else '')
    return (f'Then he deals {TAL[fler]} more cards in exactly the same way, one after the other without hurry, each to its own place: {hall}exactly where '
            'each card lands in the reference video. After each card his right hand goes back low over the felt to rest in front of him.')


def stegen(rorelse=None):
    """Klippens steg i ordning: givens tre, och med --fran-vilan vägen ur vilan före dem och vägen från kortet hem till vilan
    (över skon, PLATSEN_TILL_VILAN) i stället för givens sista. En sekvens med flera givar (en enda film) har fyra: vägen ur
    vilan, första given, de andra givarna och vägen hem; ett steg som börjar eller slutar där ingen ankarbild finns säger
    ställningen och rutan själv, (namn, ruta)."""
    givar = (rorelse or {}).get('sekvens', {}).get('givar', [])
    if len(givar) > 1:
        direkt = direkt_hem(rorelse)
        forsta = ('A2.3', givar[0]['rutor'][1])   # (första givens sista ruta: handen vid skon igen, kortet ligger ännu)
        fore_hem = (f'A3P{givar[-1]["plats"]}C1' if direkt else 'A2.3', givar[-1]['rutor'][1])
        hem = 'From the last card, return directly to the resting pose with both hands, following the reference video.' if direkt else HEM_OVER_SKON
        return (UR_VILAN, ('forsta-given', 'A2.3', forsta, FORSTA_GIVEN),
                ('de-andra-givarna', forsta, fore_hem, de_andra_givarna([g['plats'] for g in givar])),
                ('platsen-till-vilan' if direkt else 'skon-till-vilan', fore_hem, 'A1 med kortet' if direkt else 'A1 igen', hem))
    return (UR_VILAN, *STEGEN[:2], PLATSEN_DIREKT_TILL_VILAN if rorelse and direkt_hem(rorelse) else PLATSEN_TILL_VILAN) if a.fran_vilan else STEGEN


def vilans_blick(rorelse, kamera):
    """Vart dockan ser i vilan, sekvensens första ruta, sett från kameran (blicken); None utan vilan, och när blicken går in i kameran."""
    return blicken(rorelse['frames'][0], kamera) if a.fran_vilan else None


def stegens_ord(rorelse, kamera):
    """Stegens texter för filmmodellen (stegen), med det som beror på rörelsen och kameran ifyllt: hur kortet står i
    handbytet och vilken sida av det kameran ser ({bytet}, ur ankarrutan A2M), hur kortet bärs till platsen ({buret}), och
    för vilans steg kortplatsen och vart blicken går i vilan ({plats}, {blick})."""
    byteskort = rorelse['frames'][rorelse['made']['times']['meet']]['card']
    lutar, form = kortets_form(byteskort)
    bytet = 'keeps it flat on the felt' if lutar < 15 else f'raises it there until it is {form}, {kortets_sida(byteskort, kamera)}'
    blick = vilans_blick(rorelse, kamera)
    ord_ = []
    for _, _, _, gor, *eget in stegen(rorelse):
        s = {'gor': gor.format(bytet=bytet, buret=BURET[kamera['namn'] == 'spel'])}
        for e in eget:   # (vilans steg: vad huvudet gör och vad som syns av korten)
            s.update({k: v.format(plats=a.plats, blick=blick_i_ord(blick), blick_kort=blick_i_ord(blick, rakt=False)) for k, v in e.items()})
        ord_.append(s)
    return ord_


def ankarets_text(rorelse, b, kamera):
    """Vad dockan gör i ankarrutan b och var kortet är, i ord för bildmodellen: givens ankare ur rörelsens tider och tal
    (rutans_text), och vilan (A1, som inte hör till given) med sin egen mening, där blicken sägs som den valda kameran ser
    den (blicken). I vilan ligger inget kort, utom det sista kortet när handen gick direkt hem från dess plats (A1 med
    kortet); kortet i skons mynning är då nästa kort, som sekvensens första ruta har det."""
    if b['schema'] != 'A1':
        return rutans_text(rorelse, b['ruta'], b['ankare'] == 'A2.3 med kortet', kamera)
    blick = blicken(rorelse['frames'][b['ruta']], kamera)
    vilan = VILAN.format(blick=blick_i_ord(blick) + (', not into the camera' if blick else ''))
    if b['bord']['paFilten']:   # (A1 med kortet: det sista kortet ligger på sin plats, inga andra)
        kort, plats = rorelse['frames'][b['ruta']]['card'], b['bord']['paFilten'][0][1]
        return {'text': vilan + f' The card he dealt last lies face up at seat {plats}; it is the only card on the table.',
                'kortet': kortets_lage(rorelse['frames'][b['ruta']], kamera)[0],
                'kortets_hogsta_horn_m': round(kortets_lage(rorelse['frames'][b['ruta']], kamera)[1], 4), 'kortet_syns': round(kanten_mot(kort, kamera), 2)}
    sko = rorelse['frames'][0]['card']   # (kortet i skons mynning, som i vilan före given)
    return {'text': vilan, 'kortet': kortet_i_skon(sko, kamera), 'kortets_hogsta_horn_m': round(kortets_lage(rorelse['frames'][0], kamera)[1], 4),
            'kortet_syns': round(kanten_mot(sko, kamera), 2)}


def referensfilm(sandfilm, g0, g1, ut):
    """Referensfilmen för sändfilmens rutor g0–g1 (24 bilder/s, sändfilmen): de rutorna, och stillhet i ankarna före och efter
    (första och sista rutan upprepad) till hela sekunder och minst 3 s (Kling 4 tar duration som heltal, och en referensfilm
    på 3–31 s). Ett steg över 3 s ger en längre referensfilm och ett lika långt klipp, som kostar därefter. Ger referensfilmens
    tal: filen, rutorna, sekunderna, stillheten före och efter, och takten."""
    L = g1 - g0 + 1
    tot = max(math.ceil(REF_MINST * REF_FPS - 1e-9), math.ceil(L / REF_FPS - 1e-9) * REF_FPS)
    fore = (tot - L) // 2
    efter = tot - L - fore
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(sandfilm), '-vf',
                    f'trim=start_frame={g0}:end_frame={g1 + 1},setpts=PTS-STARTPTS,'
                    f'tpad=start_mode=clone:start_duration={fore / REF_FPS:.6f}:stop_mode=clone:stop_duration={efter / REF_FPS:.6f}',
                    '-r', str(REF_FPS), '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', '-an', str(ut)], check=True, **BARN)
    fick = rakna(ut)
    if fick != tot:
        sys.exit(f'{ut.name}: {fick} rutor, väntade {tot}')
    return {'ref': ut.name, 'ref_fps': REF_FPS, 'ref_rutor': tot, 'ref_s': round(tot / REF_FPS, 3), 'stilla_fore': fore, 'stilla_efter': efter}


def steg_film_ankare():
    kroppen_provad()
    rorelse, dockfilm, antal, kamera, sandfilm = filma_given()
    n, T = rorelse['frameCount'], rorelse['made']['times']
    ank = ankarna(rorelse)
    bilder = []
    for b in ank:
        # (dockfilmens ruta: rörelsens ruta gånger SAKTA, i halv fart varannan av filmens)
        ut = ta_ruta(dockfilm, b['ruta'] * SAKTA)
        bilder.append({**b, 'fil': ut.name, **({'filmruta': b['ruta'] * SAKTA} if SAKTA != 1 else {}), **ankarets_text(rorelse, b, kamera)})
        if abs(bilder[-1]['kortet_syns']) < KANT and T['leaves'] <= b['ruta'] < T['plan']:
            bilder[-1]['varning'] = 'kortet står med kanten mot kameran: en bildmodell ser det knappt'
    for f in UT.glob('ref-*.mp4'):
        f.unlink()
    av = {('A3' if b['ankare'].startswith('A3') else b['ankare']): b for b in ank}
    steg = []
    vid = lambda x: (av[x]['ankare'], av[x]['ruta']) if isinstance(x, str) else x   # ett ankare med ankarbild, eller (namn, ruta)
    g = lambda f: i_sandfilmen(f, antal)   # (dockfilmens ruta i sändfilmen)
    for nr, ((namn, fran, till, *_), ord_) in enumerate(zip(stegen(rorelse), stegens_ord(rorelse, kamera)), 1):
        (fran_namn, r0), (till_namn, r1) = vid(fran), vid(till)
        s = {'nr': nr, 'namn': namn, 'fran': fran_namn, 'till': till_namn, 'dockrutor': [r0, r1]}
        if not (a.bara_ankarbilder or a.en_film):
            f0, f1 = r0 * SAKTA, r1 * SAKTA          # stegets rutor i dockfilmen
            # steget ur sändfilmen (24 bilder/s), och stillhet i ankarna före och efter till hela sekunder
            ref = referensfilm(sandfilm, g(f0), g(f1), UT / f'ref-{nr}-{namn}.mp4')
            s.update({**({'filmrutor': [f0, f1]} if SAKTA != 1 else {}), 'sandrutor': [g(f0), g(f1)], 'rutor_i_steget': g(f1) - g(f0) + 1, **ref})
        s.update(ord_)
        steg.append(s)
    hela = None
    if a.en_film:
        # Hela sändfilmen som en enda referensfilm: i hela sekunder och minst 3 s, fylld med stillhet i första och sista ankaret.
        rutor = sand_rutor(antal)
        if math.ceil(rutor / REF_FPS - 1e-9) > FILM_HOGST:
            sys.exit(f'steg 5: dockfilmen är {antal / FPS:.1f} s, och Kling 4 gör en film på högst {FILM_HOGST} s med referensfilmer på tillsammans högst {FILM_HOGST} s: '
                     'ta färre givar i filmen' + (', eller hel fart' if SAKTA != 1 else ''))
        hela = referensfilm(sandfilm, 0, rutor - 1, UT / 'ref-hela.mp4')
    blick = vilans_blick(rorelse, kamera)   # (None när blicken i vilan går in i kameran, som genom livebordets)
    som_klipp = 'som en film' if a.en_film or a.bara_ankarbilder else f'som {ANTAL[len(steg)]} klipp'
    hur = (f'sekvens från vilan till vilan ({", ".join(rorelse["sekvens"]["rorelser"])}, {n} rutor vid {FPS} rutor/s) {som_klipp}' if a.fran_vilan else
           f'giv till plats {a.plats} (dockan/rorelser/{giv()}.json, {n} rutor vid {FPS} rutor/s) {som_klipp}')
    (UT / 'dockans-rutor.json').write_text(json.dumps({
        'lage': 'ankarklipp',
        'om': f'{NAMN}s {hur} mellan '
              f'rörelseschemats ankare, genom {kamerans_ord(a.kamera)} i editorns nyckelutseende med korten som ett lager (ett kort finns i filmen från att det '
              f'delas ut tills handen har nått nästa ankare), ur dockfilmen {dockfilm.name} (personen/ny_dealer.py --ankarklipp). bilder: ankarrutorna, '
              f'med texten om vad dockan gör och var kortet är ur rörelsens egna tal, och bordet i ankaret (bord, som filmregistret skriver det); steg: '
              f'varje klipps referensfilm, skuren ur samma tagning i {REF_FPS} bilder/s (sandfilm; sandrutor är stegets rutor där, ref_rutor, '
              f'stilla_fore och stilla_efter referensfilmens, i ref_fps), dockrutorna i steget och hur många stilla rutor som ligger före och efter '
              f'(stillheten klipps bort efteråt).'
              + (f' Kameran är {kamerans_ord(a.kamera)} (kamera; standarden/kameror.ts platsensKamera), inte livebordets: det texterna säger i bildens '
                 'termer är räknat ur den, och ankarbilderna är den kamerans egna.' if a.kamera != 'spel' else '')
              + (f' I vilan ser dockan mot livebordets kamera, {blick["grader"]} grader förbi den här (blick_i_vilan: åt bildens '
                 f'{"höger" if blick["at"] == "right" else "vänster"}), och texterna säger det.' if blick else '')
              + (f' Dockan spelar i farten {a.fart:g}: dockfilmens ruta är rörelsens ruta gånger {SAKTA} (filmruta, filmrutor), och ruta och dockrutor är rörelsens.' if SAKTA != 1 else '')
              + (' En enda film genom ankarbilderna, utan referensfilm (--bara-ankarbilder): stegen har ingen referensfilm.' if a.bara_ankarbilder else '')
              + (' En enda film med alla stadier (--en-film): hela sändfilmen är referensfilmen (en_film: filen, och hur många stilla rutor som '
                 'ligger före och efter), och stegen har ingen egen.' if hela else ''),
        'giv': giv(), 'dockan': dockans_marke(rorelse['sekvens']['rorelser'] if a.fran_vilan else [giv()]),
        'kalla': kallan_av(giv()), **({'kamera': a.kamera} if a.kamera != 'spel' else {}), **({'blick_i_vilan': blick} if blick else {}),
        'kortlager': True, 'liv': None if a.utan_liv else LIV, **({'sandfilm': {'fil': sandfilm.name, 'fps': REF_FPS, 'rutor': sand_rutor(antal)}} if sandfilm else {}),
        **({'sekvens': rorelse['sekvens']} if a.fran_vilan else {}), **({'fart': a.fart, 'rorelsens_rutor': n} if SAKTA != 1 else {}),
        **({'bara_ankarbilder': True} if a.bara_ankarbilder else {}), **({'en_film': hela} if hela else {}),
        'rutor': antal, 'fps': FPS, 'tider': T, 'rygg': a.rygg, 'kortrygg': {'nyckel': 'röd' if a.rygg == 'rod' else 'gul', 'vanlig': 'röd'}, 'bilder': bilder, 'steg': steg},
        ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'dockfilmen {rel(dockfilm)} ({antal} rutor); ankarna {", ".join(f"{b["ankare"]} ruta {b["ruta"]}" for b in ank)}'
          + ('; en film genom ankarbilderna, ingen referensfilm' if a.bara_ankarbilder else
             f'; en film med alla stadier, referensfilmen {hela["ref"]} ({hela["ref_s"]:g} s, stilla {hela["stilla_fore"]}+{hela["stilla_efter"]})' if hela else '; referensfilmerna '
             + ', '.join(f'{s["ref"]} (steget {s["rutor_i_steget"]} rutor, stilla {s["stilla_fore"]}+{s["stilla_efter"]})' for s in steg)), flush=True)
    for b in bilder:
        if b.get('varning'):
            print(f'  OBS {b["ankare"]}: {b["varning"]}', flush=True)


def k_namn(namn):
    """Bildens namn skalad till 1728 x 972 för Kling (som elfte provet): k-start.png, k-sista.png, k-NN.png för mellan-NN.png."""
    m_ = re.fullmatch(r'mellan-(\d+)\.png', namn)
    return f'k-{m_.group(1)}.png' if m_ else f'k-{namn}'


VANTAR = {}    # ankarbilder som tas ur en tidigare omgång där de är beställda men inte gjorda än: anropet som ska läggas först
BIBLIOTEKET = CASINO / 'filmen' / 'bibliotek'   # filmbiblioteket: personens register per kamera och dess filer (lagret/filmregister.ts)
FANN = {}      # vad biblioteket gav för varje ankare: bilden som togs, och vad varje prövad bild fann


def registrets_kamera(kam):
    """Kamerans namn i filmregistret: plats4 för livebordets (spel), annars platsens."""
    return 'plats4' if kam == 'spel' else kam


def bibliotekets_ankarbilder(kam):
    """Personens ankarbilder för kameran ur hennes register i biblioteket (filmen/bibliotek/<person>/<kamera>.json, slag
    ankarbild), i registrets ordning, var och en med hans bedömning ur hans anteckningar (domen/anteckningar.json: det
    senaste han har sagt med ett val bland radens omdome, som lagret/filmregister.ts bedomningAv). Tom utan register."""
    fil = BIBLIOTEKET / a.person / f'{registrets_kamera(kam)}.json'
    if not fil.is_file():
        return []
    try:
        notes = json.loads((CASINO / 'domen' / 'anteckningar.json').read_text(encoding='utf-8')).get('notes', [])
    except (OSError, ValueError):
        notes = []
    val = {n['id']: n for n in notes if isinstance(n, dict) and isinstance(n.get('id'), int) and n.get('choice') in ('bra', 'inte-bra')}

    def bedomning(omdome):
        sagda = sorted((val[i] for i in omdome or [] if i in val), key=lambda n: (n.get('at', ''), n['id']))
        return sagda[-1]['choice'] if sagda else None
    return [{**r, 'bedomning': bedomning(r.get('omdome'))} for r in json.loads(fil.read_text(encoding='utf-8')).get('rader', []) if r.get('slag') == 'ankarbild']


def samma_bord(x, y):
    """Två bord (filmregistrets bord) är samma: samma kort på filten, i handen och i slasken, och inget annat som skiljer."""
    lika = lambda b: (sorted(b.get('paFilten', [])), b.get('iHanden', 0), b.get('iSlasken', 0), sorted(b.get('kortMedRyggUpp', [])), b.get('treMarker'))
    return lika(x or {}) == lika(y or {})


def ur_biblioteket(b, rader):
    """Bilden för ankarrutan b ur personens bibliotek för kameran (rader: bibliotekets_ankarbilder), eller None: en ankarbild
    för samma ankare i rörelseschemat (b schema) med samma bord (b bord: inga liggande kort, utom det som just har landat),
    gjord med samma grundmin (GRUNDMIN; en rad utan min är allvarlig), som han inte har sagt Inte bra om, vars fil är den
    registret säger (sha256), och vars docka, dockans ruta som bilden gjordes efter, är samma bild som dockans ruta i
    ankaret nu (jamfor_bilder). Hans Bra går först, sedan den senaste. En rad utan dockans ruta tas inte: den går inte att
    pröva mot dockan, som byggs om (STATUS: ankarbilderna tas om efter handens ombygge). FANN säger vad varje prövad fann."""
    fann = FANN.setdefault(b['ankare'], {'tagen': None, 'provade': []})
    kandidater = [(i, r) for i, r in enumerate(rader) if r.get('ankare') == b['schema'] and samma_bord(r.get('bord'), b['bord'])
                  and r.get('min', 'allvarlig') == GRUNDMIN['namn'] and r.get('bedomning') != 'inte-bra']
    for _, r in sorted(kandidater, key=lambda x: (x[1].get('bedomning') != 'bra', -x[0])):
        fil, docka = CASINO / r['fil'], CASINO / r['docka'] if r.get('docka') else None
        if not fil.is_file() or filens_sha256(fil) != r.get('sha256'):
            fann['provade'].append({'id': r['id'], 'fann': 'filen saknas eller är en annan än registret säger'})
            continue
        if not docka or not docka.is_file():
            fann['provade'].append({'id': r['id'], 'fann': 'registret säger inte vilken ruta av dockan bilden gjordes efter: den går inte att pröva mot dockan nu'})
            continue
        samma, sagt = jamfor_bilder(UT / b['fil'], docka)
        fann['provade'].append({'id': r['id'], **({'bedomning': r['bedomning']} if r.get('bedomning') else {}),
                                'fann': f'dockans ruta {b["ruta"]} mot rutan bilden gjordes efter: {sagt}' + (': samma' if samma else ': inte samma ställning')})
        if samma:
            fann['tagen'] = r['id']
            return r
    return None


def k_ur_biblioteket(r):
    """Bibliotekets bild r skalad till 1728 x 972 för Kling, som en omgångs ankarbilder (k_namn), i omgångens ut/ under radens
    id (k-<id>.png): gratis och här på datorn, och görs om när den saknas. Namnet är bildens, så att ett anrop med en annan
    bild ur biblioteket aldrig får samma kännetecken."""
    k = i_mappen(UT, 'ut') / f'k-{r["id"]}.png'
    if not k.is_file():
        k.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(CASINO / r['fil']), '-vf', 'scale=1728:972:flags=lanczos', str(k)], check=True, **BARN)
    return k


def tidigare_omgangar(kamera):
    """De tidigare omgångarna bredvid den här som är filmade genom samma kamera, den senaste först. En omgång genom en annan
    kamera är aldrig med: dess bilder är en annan vy, också där dockans ruta skulle råka jämföras lika."""
    if not a.omgang or not BAS.is_dir():
        return []
    return sorted((d for d in [BAS, *BAS.iterdir()] if d.is_dir() and d != UT and omgangens_kamera(d) == kamera),
                  key=lambda d: (d / 'dockans-rutor.json').stat().st_mtime, reverse=True)


def tidigare_bild(b, kamera):
    """Bilden för ankarrutan b ur en tidigare omgång genom samma kamera (den senaste först) där dockans ruta för samma ankare
    är densamma och bilden är gjord, eller beställd där (ett av omgångens anrop har den som sitt "ut"); annars None. En ankarbild görs
    en gång per person och kamera (handbytet och landningen en gång per källa): en omgång i en annan fart, en film genom
    samma ankarbilder eller en omgång med en annan källas givar beställer den inte igen där ställningen är densamma. JAMFORT säger vad jämförelsen fann, och VANTAR vilket anrop som ska läggas först när bilden inte är gjord än."""
    if not a.omgang or not BAS.is_dir():
        return None
    for d in tidigare_omgangar(kamera):
        fore = json.loads((d / 'dockans-rutor.json').read_text(encoding='utf-8'))['bilder']
        for i, f in enumerate(fore):
            namn = f.get('ut') or ('start.png' if i == 0 else 'sista.png' if i == len(fore) - 1 else f'mellan-{f["ruta"]:02d}.png')
            # (samma ankare; en omgång från före ankarklippen säger inget ankare, och paras på rutan)
            if not (f['ankare'] == b['ankare'] if 'ankare' in f else f['ruta'] == b['ruta']):
                continue
            gjord = (d / 'ut' / namn).exists() and (d / 'ut' / k_namn(namn)).exists()
            bestalld = None if gjord else next((x for x in sorted((d / 'anrop').glob('*.json')) if x.name != 'kostnad.json'
                                                and json.loads(x.read_text(encoding='utf-8')).get('ut') == rel(d / 'ut' / namn)), None)
            if not (gjord or bestalld):
                continue
            if samma_bild(UT / b['fil'], d / f['fil'], b['ankare'], f'ruta {b["ruta"]} mot omgången {rel(d)}, ruta {f["ruta"]}'):
                if bestalld:
                    VANTAR[b['ankare']] = rel(bestalld)
                    JAMFORT[b['ankare']] += f' (beställd där, inte gjord än: {rel(bestalld)} läggs först)'
                return d / 'ut' / namn
            break   # (den omgångens bild av rutan är en annan ställning, till exempel en annan källas handbyte: en äldre omgång kan ha samma)
    JAMFORT.setdefault(b['ankare'], f'ingen tidigare omgång{"" if kamera == "spel" else f" genom {kamerans_ord(kamera)}"} har en bild av {b["ankare"]} (ruta {b["ruta"]})')
    return None


def steg_anrop_ankare():
    if 5 not in KOR:
        kroppen_provad()
    p = json.loads(PFIL.read_text(encoding='utf-8'))
    R = json.loads((UT / 'dockans-rutor.json').read_text(encoding='utf-8'))
    if R.get('lage') != 'ankarklipp':
        sys.exit('steg 6 --ankarklipp: omgångens rutor är inte gjorda med --ankarklipp (kör --steg 5 --ankarklipp först)')
    dockan_som_filmad(R)
    if not R.get('kortlager') or any('bord' not in b for b in R['bilder']):
        sys.exit(f'steg 6 --ankarklipp: omgången i {rel(UT)} är filmad före kortregeln i tagningen och referensfilmen i {REF_FPS} bilder/s '
                 '(Jakob 2026-12-03): kör steg 5 igen (--steg 5-6), så att kortet försvinner i dockans film och ankarbilderna kan tas ur biblioteket')
    n, ank, steg = R['rutor'], R['bilder'], R['steg']
    rod = R.get('rygg') == 'rod'            # (omgångens val när den filmades, inte kommandots nu)
    ryggord = 'red' if rod else 'yellow'
    # Kameran: omgångens när den filmades (dockans-rutor.json kamera; utan ordet livebordets), inte kommandots nu.
    kam = R.get('kamera', 'spel')
    if KAMERA_SAGD and a.kamera != kam:
        sys.exit(f'steg 6: omgången är filmad genom {kamerans_ord(kam)}, inte med --kamera {a.kamera}: kör steg 5 med den kameran först (i en egen omgång, --omgang {a.kamera})')
    annan = kam != 'spel'                   # en annan plats kamera än livebordets
    utseende = p.get('utseende') or 'the same face, age, hair and clothes as in those images'
    A = i_mappen(UT, 'anrop')   # (på verklig plats i omgången: förra körningens anrop tas bort här)
    A.mkdir(parents=True, exist_ok=True)
    fj = lambda f: f'$file:{rel(f)}'
    in_ = lambda sort: fj(bilden(sort))   # (personens standardbild, den mätningen läste)
    JAMFORT.clear()
    VANTAR.clear()
    FANN.clear()
    # Varje ankarbild, i ordning: ur personens bibliotek för kameran, där en bild av ankaret med samma bord, samma grundmin och
    # gjord efter samma ruta av dockan finns (ur_biblioteket); annars samma bild som ett tidigare ankare i tagningen med samma
    # bord och samma ruta av dockan (vilan igen är vilan); annars ur en tidigare omgång genom samma kamera där dockans ruta är
    # densamma, också beställd men inte gjord (tidigare_bild); annars görs den nu, och ett anrop skrivs.
    rader = bibliotekets_ankarbilder(kam)
    lib, gjord, samma_som = {}, {}, {}
    for i, b in enumerate(ank):
        r = ur_biblioteket(b, rader)
        if r:
            lib[b['ankare']] = r
            continue
        forr = next((x for x in ank[:i] if x['schema'] == b['schema'] and samma_bord(x['bord'], b['bord']) and jamfor_bilder(UT / b['fil'], UT / x['fil'])[0]), None)
        if forr:
            samma_som[b['ankare']] = samma_som.get(forr['ankare'], forr['ankare'])
            continue
        gjord[b['ankare']] = tidigare_bild(b, kam)
    per_ankare = {b['ankare']: b for b in ank}
    bildens = lambda b: per_ankare[samma_som.get(b['ankare'], b['ankare'])]   # (ankaret vars bild används: vilan igen är vilan)
    bild = lambda b: (CASINO / lib[bildens(b)['ankare']]['fil'] if bildens(b)['ankare'] in lib else gjord.get(bildens(b)['ankare']) or UT / 'ut' / bildens(b)['ut'])
    kbild = lambda b: (k_ur_biblioteket(lib[bildens(b)['ankare']]) if bildens(b)['ankare'] in lib else bild(b).with_name(k_namn(bild(b).name)))
    ny = lambda b: b['ankare'] not in lib and b['ankare'] not in samma_som and not gjord.get(b['ankare'])   # (görs nu: ett anrop skrivs)
    # (omgångens val när den filmades, inte kommandots nu: sekvensen från vilan, farten, och en film utan referensfilm)
    fran_vilan, bara, fart = bool(R.get('sekvens')), bool(R.get('bara_ankarbilder')), R.get('fart', 1)
    hela = R.get('en_film')        # en enda film med hela sändfilmen som referensfilm (--en-film): filen och dess längd
    film = bara or bool(hela)      # omgången är en enda film genom ankarbilderna, utan klipp
    ref_fps = lambda x: x.get('ref_fps', FPS)   # (referensfilmens takt; en omgång från före sändfilmen i 24 hade dockfilmens)
    av = {('A3' if b['ankare'].startswith('A3') else b['ankare']): b for b in ank}
    a23, a2m, a3, a23k, a1, a1i, a1k = (av.get(x) for x in ('A2.3', 'A2M', 'A3', 'A2.3 med kortet', 'A1', 'A1 igen', 'A1 med kortet'))
    # Flera givar i en film (omgångens val när den filmades, --plats 4,6): givarnas platser i den ordning korten ges. Ankarbilderna
    # är första givens, och den sista är A1 med alla korten.
    # En omgång med en enda giv säger platsen i sin kortbild (A3PnC1): utan det skrev steg 6 för sig texterna för förvalets plats 4.
    platser = [g['plats'] for g in R.get('sekvens', {}).get('givar', [])]
    if len(platser) < 2:
        m = re.match(r'A3P([1-7])C', (a3 or {}).get('schema', ''))
        platser = [int(m.group(1))] if m else platser[:1]
    flera = len(platser) > 1
    if platser and not PLATS_SAGD:   # (omgångens val när den filmades, inte kommandots förval)
        PLATSER[:] = platser
        a.plats = platser[0]
    elif PLATS_SAGD and PLATSER != (platser or PLATSER[:1]):
        sys.exit(f'steg 6: omgången är filmad med {"givar till plats " + ", ".join(map(str, platser)) if flera else f"en giv till plats {platser[0]}" if platser else "en giv"}, inte med --plats {",".join(map(str, PLATSER))}: '
                 'kör steg 5 med de platserna först' + (f', eller steg 6 med --plats {",".join(map(str, platser))}' if platser else ''))
    # Givens källa: omgångens när den filmades (dockans-rutor.json), inte kommandots nu.
    kalla = R.get('kalla') or kallan_av(R.get('giv')) or standardgiven()
    if a.kalla and a.kalla != kalla:
        sys.exit(f'steg 6: omgången är filmad med {kalla.capitalize()}s giv, inte med --kalla {a.kalla}: kör steg 5 med den källan först (i en egen omgång, --omgang {a.kalla})')
    antal_kort = TAL[len(platser)] if flera else 'one'
    pa_plats = f'{", ".join(map(str, platser[:-1]))} och {platser[-1]}' if flera else str(a.plats)
    hur = (f'gör sekvensen från vilan till vilan med givar till plats {pa_plats} ({", ".join(R["sekvens"]["rorelser"])})' if flera else
           f'gör sekvensen från vilan till vilan med given till plats {a.plats} ({", ".join(R["sekvens"]["rorelser"])})' if fran_vilan else
           f'gör given till plats {a.plats} ({R.get("giv") or giv()})')
    som = (f'som en film genom {len(ank)} ankarbilder, utan referensfilm' if bara else
           f'som en film med alla stadier, med hela dockans tagning i {ref_fps(hela)} bilder/s som referensfilm och {len(ank)} ankarbilder' + (f', med dockan i farten {fart:g}' if fart != 1 else '') if hela else
           f'som {ANTAL[len(steg)]} klipp mellan ankarbilder, med dockans tagning i {ref_fps(steg[0])} bilder/s som referensfilm' + (f', med dockan i farten {fart:g}' if fart != 1 else ''))
    vad = (f'En ny dealer ur bilder: {NAMN.capitalize()} (personen/bilder/{p["person"]}), dockan grunddockan skalad efter personen '
           f'(personen/ny_dealer.py --ankarklipp), {hur} vid livebordet i nyckelfärgerna, med korten som ett lager i dockans tagning'
           f'{f", sedd genom {kamerans_ord(kam)}" if annan else ""}, {som}.')
    # Det bilden visar, sagt som omgångens kamera ser det (livebordets ser dealern framifrån, kortet i skons mynning med
    # ryggen utåt, och blicken i vilan rakt in i kameran; en annan plats kamera ser honom från sidan, från platserna närmast
    # skon kortet i mynningen på kant, och blicken i vilan förbi sig):
    kamera = kameran(kam)
    fran = vyn(kamera)                 # varifrån dealern syns: 'from the front'
    blick = R.get('blick_i_vilan')     # vart blicken går i vilan (steg 5, blicken); None: in i kameran
    # (kortet i skons mynning visar ryggen där kameran ser den, ankarrutan A2.3:s kortet_syns; en omgång från före det säger inget)
    skon = (f'with the {ryggord} deck and the front card showing its {ryggord} back in its mouth', f'with the {ryggord} deck in it',
            f'A {ryggord} card shows in the mouth of the shoe all the time.') if a23.get('kortet_syns', -1) <= -KANT else (
            'with its deck of cards in it exactly as the first image shows it', 'with its deck in it', 'The card shoe keeps its deck in it all the time, as the frames show it.')
    plattan = 'at the mouth of the shoe' if annan else 'in front of the shoe'   # (den klara biten ligger framför skons mynning: "framför" i bilden bara genom livebordets kamera)
    # (slasklådan står i tagningen, tom, som i ankarbilderna i personens bibliotek; vid bordets vänstra ände i livebordets bild)
    lada = 'the clear discard box, which stays empty' if annan else 'the clear discard box at the left end of the table, which stays empty'
    rest = ('Everything else stays exactly as in the first image: his face, hair and clothes, the clear card shoe at the same place, '
            f'size and angle {skon[1]}, the small clear plate {plattan}, {lada}, the flat green background and the plain green table '
            'with no print and no texture; only soft natural shadows of his arms and hands on the table. The same framing and camera; a photograph.')
    # Kortets utseende i ord, bara för de sidor kameran ser i bilden eller klippet (ur omgångens rörelse). En persons femte
    # omgång 2026-11-27: första klippets text beskrev också framsidan (vit, turkos ram, rosa märke), som aldrig syns där,
    # och Kling 4 ritade den som ett stort vitt kort liggande på filten genom hela klippet (rörelsens likhet 0,73 mot 0,97).
    rorelse = json.loads(((UT / 'rorelse.json') if (UT / 'rorelse.json').exists() else giv_fil()).read_text(encoding='utf-8'))
    ryggen = ('Its back is plain deep red with a white border all around, like the back of a real playing card but with no pattern' if rod else
              'Its back is solid yellow with a thin cyan border and a small magenta mark')
    framsidan = 'ts face is plain white with a thin cyan border and a small magenta mark in one corner'

    def kortets_utseende(r0, r1):
        """Kortets utseende för dockrutorna r0–r1: de sidor kameran ser där (kortet på kant räknas inte)."""
        sett = [kanten_mot(rorelse['frames'][k]['card'], kamera) for k in range(r0, r1 + 1)]
        rygg, fram = any(v <= -KANT for v in sett), any(v >= KANT for v in sett)
        if rygg and not fram:
            return f'{ryggen}. Only the back of the card is ever seen here; its face is never shown.'
        if fram and not rygg:
            return f'I{framsidan}. Only the face of the card is ever seen here; its back is never shown.'
        return f'{ryggen}, and i{framsidan}.'
    ett_kort = 'The card he deals is the only card outside the shoe: no other card, sheet or object ever appears on the table.'
    # Anropen för de ankarbilder som görs nu (ny): de andra tas ur biblioteket, ur tagningen eller ur en tidigare omgång. En ny
    # ankarbild görs så att den tjänar i varje sekvens som går genom ankaret (Jakob 2026-12-03): utan liggande kort, utom det
    # kort som just har landat. A2.3 görs ur personens bilder; de andra är ändringar av en bild före dem, så att ansiktet och
    # bordet är samma bildpunkter (grundminen sägs bara i de bilder som gör ansiktet: A2.3 och A1).
    lada_i = '' if annan else ' at the left end of the table'
    anrop = {}
    if ny(a23):
        anrop['a23'] = {'name': f'{NAMN}-ny-dealer-{OMG}a23', 'what': f'{vad} Ankarbilden A2.3 (redo vid skon): dockans ruta {a23["ruta"]} omgjord till personen ur personens tre bilder.',
                        'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('start'), 'ut': rel(bild(a23)),
                        'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                 'promptText': ('The first image is a 3D render of a white, bald mannequin as a blackjack dealer behind a half-round table, seen '
                                                f'from the players\' side, {fran} and from well above, so that he is in the upper half of the picture and the '
                                                'table fills the lower half. Everything around him is plain green for chroma keying: a flat green background and a smooth '
                                                f'green table with a padded green rail. Replace the mannequin with the real man shown in the second, third and fourth images: '
                                                f'{utseende}, {GRUNDMIN["ord"]}. Keep everything else exactly as in the first image: the same camera, framing and '
                                                'perspective, his head at the same height and the same size in the picture, and the same body pose, his head bowed toward '
                                                f'the table exactly as the mannequin\'s and his eyes on the card at the mouth of the shoe, not on the camera. {a23["text"]} {a23["kortet"]} Both '
                                                'elbows are bent as the mannequin\'s, and every finger is in the same position as the mannequin\'s. The table stays plain, '
                                                'even green with no print, and the background the same flat green. The clear plastic card shoe stays exactly as it is, '
                                                f'{skon[0]}, and the small clear plate on the felt {"at its mouth" if annan else "in front of it"}. The clear discard box{lada_i} '
                                                'stays exactly as it is, and empty. Behind him there is only the flat green background. A photorealistic photograph of the man: natural skin, natural hands with five '
                                                'fingers, no ring, no watch, soft even light from above. Do not add, remove or move any object, and no card lies on the felt.'),
                                 'referenceImages': [{'uri': fj(UT / a23['fil']), 'tag': 'scene'}, {'uri': in_('portratt'), 'tag': 'face'},
                                                     {'uri': in_('halvfigur'), 'tag': 'half'}, {'uri': in_('helfigur'), 'tag': 'full'}]}}
    # A3PnC1: en ändring av A2.3, med kortet som just har landat under handen där dockans ligger, och inget annat kort
    if ny(a3):
        anrop['a3'] = {'name': f'{NAMN}-ny-dealer-{OMG}{a3["ankare"].lower()}', 'what': f'{vad} Ankarbilden {a3["ankare"]} (kortet har landat och handen lämnar det): en ändring av A2.3, dockans ruta {a3["ruta"]} som ställning; kortet som just har landat är det enda på bordet.',
                       'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'), 'ut': rel(bild(a3)),
                       'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen {fran} and from well '
                                               'above, ready at the card shoe; no card lies on the table. The second image is a white 3D mannequin at the same table, seen from exactly '
                                               'the same camera at this very moment; it only shows the pose and the card. Move only his arms, hands and head so that they match the '
                                               'mannequin\'s, at the same places in the picture; his eyes are on the card he has laid. ' + f'{a3["text"]} {a3["kortet"]} '
                                               f'The card he has just laid lies face up at seat {a.plats} under his hand, at the place, size and angle of the mannequin\'s card. '
                                               f'{kortets_utseende(a3["ruta"], a3["ruta"])} It is the only card on the table: no other card lies anywhere on the felt. Take '
                                               f'nothing else from the second image: not its white skin, its bald head or its face. {rest}'),
                                'referenceImages': [{'uri': fj(bild(a23)), 'tag': 'edit'}, {'uri': fj(UT / a3['fil']), 'tag': 'pose'}]}}
    # A2M: en ändring av A2.3 (inget kort på filten), kortet i händerna som dockans
    if ny(a2m):
        anrop['a2m'] = {'name': f'{NAMN}-ny-dealer-{OMG}a2m', 'what': f'{vad} Ankarbilden A2M (handbytet): en ändring av A2.3, dockans ruta {a2m["ruta"]} som ställning.',
                        'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'), 'ut': rel(bild(a2m)),
                        'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                 'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen {fran} and from well '
                                                'above, ready at the card shoe; no card lies on the table. The second image is a white 3D mannequin at the same table, seen '
                                                'from exactly the same camera at this very moment; it only shows the pose. Move only his arms, hands and head so that they '
                                                f'match the mannequin\'s, at the same places in the picture; his eyes are on the card in his hands. {a2m["text"]} The card in his hands is at the place, size and '
                                                f'angle of the mannequin\'s card. {a2m["kortet"]} {kortets_utseende(a2m["ruta"], a2m["ruta"])} No card lies on the table. Take nothing else from the second image: not its white '
                                                f'skin, its bald head or its face. {rest}'),
                                 'referenceImages': [{'uri': fj(bild(a23)), 'tag': 'edit'}, {'uri': fj(UT / a2m['fil']), 'tag': 'pose'}]}}
    # A1 (vilan, --fran-vilan): en ändring av A2.3 (inget kort på filten) med dockans första ruta som ställning. I A2.3 är
    # huvudet böjt mot bordet; här ser hon in i kameran, så porträttet är med som tredje bild för ansiktet framifrån. Genom en
    # annan plats kamera ser hon förbi den (blick), och ansiktet syns så många grader från sidan: texten säger det.
    ansiktet = 'now seen from the front' if not blick else f'now raised and turned about {blick["grader"]} degrees away from the camera, toward the {blick["at"]} of the picture, as the mannequin\'s head is'
    if a1 and ny(a1):
        anrop['a1'] = {'name': f'{NAMN}-ny-dealer-{OMG}a1', 'what': f'{vad} Ankarbilden A1 (vilan): en ändring av A2.3, dockans ruta {a1["ruta"]} som ställning och porträttet för ansiktet{"" if blick else " framifrån"}.',
                       'endpoint': '/v1/text_to_image', 'expectCredits': anropets_pris({**BILD, 'referenceImages': [None] * 3}), 'ut': rel(bild(a1)),
                       'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen {fran} and from well '
                                               'above, ready at the card shoe; no card lies on the table. The second image is a white 3D mannequin at the same table, seen '
                                               'from exactly the same camera at this very moment; it only shows the pose. Move only his body, arms, hands and head so that '
                                               'they match the mannequin\'s, at the same places in the picture: his head is at the same place and the same size in the '
                                               f'picture as the mannequin\'s, and every finger is in the same position as the mannequin\'s. {a1["text"]} {a1["kortet"]} No card lies '
                                               f'on the table. The third image is a portrait of the same man: his face, {ansiktet}, is the face in the third '
                                               f'image, with {GRUNDMIN["ord"]}. Take nothing else from the second image: not its white skin, its bald head or its '
                                               f'face. {rest}'),
                                'referenceImages': [{'uri': fj(bild(a23)), 'tag': 'edit'}, {'uri': fj(UT / a1['fil']), 'tag': 'pose'}, {'uri': in_('portratt'), 'tag': 'face'}]}}
    # Vilan igen, när sekvensen är slut (A1 igen): samma bild som vilan i början, utom där dockan står annorlunda där; då en
    # ändring av A1 med dockans sista ruta som ställning
    if a1i and ny(a1i):
        anrop['a1-igen'] = {'name': f'{NAMN}-ny-dealer-{OMG}a1-igen', 'what': f'{vad} Ankarbilden A1 igen (vilan när sekvensen är slut): en ändring av A1, dockans ruta {a1i["ruta"]} som ställning, eftersom dockan inte står exakt som i vilan i början.',
                            'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'), 'ut': rel(bild(a1i)),
                            'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                     'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen {fran} and from well '
                                                    'above, at rest with both hands on the table; no card lies on the table. The second image is a white 3D mannequin at the same '
                                                    'table, seen from exactly the same camera at this very moment; it only shows the pose. Move only his body, arms, hands and '
                                                    'head so that they match the mannequin\'s, at the same places in the picture, and every finger is in the same position as the '
                                                    f'mannequin\'s. {a1i["text"]} No card lies on the table. Take nothing else from the second image: not its white skin, its bald '
                                                    f'head or its face. {rest}'),
                                     'referenceImages': [{'uri': fj(bild(a1)), 'tag': 'edit'}, {'uri': fj(UT / a1i['fil']), 'tag': 'pose'}]}}
    # A2.3 med kortet (en giv ensam: tagningen slutar vid skon med kortet kvar på sin plats): en ändring av A3PnC1, där bara
    # högern går hem och kortet är samma bildpunkter
    if a23k and ny(a23k):
        anrop['a23-kort'] = {'name': f'{NAMN}-ny-dealer-{OMG}a23-kort', 'what': f'{vad} Ankarbilden A2.3 med kortet: en ändring av {a3["ankare"]}, dockans ruta {a23k["ruta"]} som ställning; högern hemma vid skon, och kortet som just har landat kvar på plats {a.plats}, samma bildpunkter.',
                             'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'), 'ut': rel(bild(a23k)),
                             'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                      'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen {fran} and from well '
                                                     f'above, with the card he has just dealt lying face up at seat {a.plats} under his right hand. The second image is a white 3D '
                                                     'mannequin at the same table, seen from exactly the same camera at this very moment; it only shows the pose. Move only his arms, '
                                                     f'hands and head so that they match the mannequin\'s, at the same places in the picture: he is ready at the card shoe again. {a23k["text"]} '
                                                     'The card stays exactly as it is in the first image, at the same pixels, the same place, size and angle: it does not move, slide or '
                                                     'turn, no hand touches it, and it is the only card on the table. Take nothing else from the second image: not its white skin, its '
                                                     f'bald head or its face. {rest}'),
                                      'referenceImages': [{'uri': fj(bild(a3)), 'tag': 'edit'}, {'uri': fj(UT / a23k['fil']), 'tag': 'pose'}]}}
    # A1 med kortet (flera givar, där handen går direkt hem från sista platsen och svansen bär det sista kortet hem): A1 med
    # det kortet inlagt där dockans kort ligger i sekvensens sista ruta, och inga andra. Den är filmens sista bild: utan en
    # sista bild slutade filmen med två givar cirka 4 cm från där den började (granskaren 2026-11-30).
    if a1k and ny(a1k):
        sist = a1k['bord']['paFilten'][0][1]
        anrop['a1-kort'] = {'name': f'{NAMN}-ny-dealer-{OMG}a1-kort', 'what': f'{vad} Ankarbilden A1 med kortet, sekvensens sista bild: vilan med det sista kortet liggande på plats {sist}, framsidan upp, där dockans kort ligger i sekvensens sista ruta ({a1k["ruta"]}); handen gick direkt hem från det, och det är det enda kortet på bordet.',
                            'endpoint': '/v1/text_to_image', 'expectCredits': kostnad('andring'), 'ut': rel(bild(a1k)),
                            'body': {'model': 'gpt_image_2_6_sunburst', 'ratio': '2560:1440', 'quality': 'high',
                                     'promptText': (f'Edit the first image: a photograph of a casino dealer at a green-screen table, seen {fran} and from well '
                                                    'above, at rest with both hands on the table. No card lies on the table. Add one playing card lying flat on the table, face up, exactly '
                                                    'where the card lies in the second image: the same place, size and angle in the picture. The card has a plain white face '
                                                    'with a thin cyan border and a small magenta mark in one corner. The second image is a white 3D mannequin at the same '
                                                    'table, seen from exactly the same camera; take only the card\'s place, size, angle and look from it. Change nothing else: '
                                                    'everything stays exactly as in the first image, at the same pixels. No other card appears, and there is only a thin soft '
                                                    'shadow under the card\'s edge. The same framing and camera; a photograph.'),
                                     'referenceImages': [{'uri': fj(bild(a1)), 'tag': 'edit'}, {'uri': fj(UT / a1k['fil']), 'tag': 'pose'}]}}
    per_namn = {b['ankare']: b for b in ank}
    sakta = ' The whole movement is slow, exactly as slow and even as in the reference video; he never speeds up.' if fart != 1 else ''

    def klippanrop(s, tagning=1):
        """Anropet för klipp s: Kling 4 med stegets två ankarbilder som första och sista bild och dess referensfilm. Priset
        är klippets eget: det hänger på stegets egen referensfilms längd, som anropet säger (inputSeconds), och klippet är
        lika långt som den, i hela sekunder (3 s när steget ryms i det). En tagning över 1 är en ny tagning av samma klipp
        (--om-klipp), med eget namn i liggaren och egen fil. Vilans steg säger själva vad huvudet gör och vad som syns av
        korten (stegets huvud och kortet); givens steg säger att blicken följer kortet och hur kortet ser ut."""
        fran, till = per_namn[s['fran']], per_namn[s['till']]
        t = f'-t{tagning}' if tagning > 1 else ''
        klipp_s = max(KLIPP_S, math.ceil(s['ref_s'] - 1e-9))
        huvud = s.get('huvud') or 'His head stays bowed toward the table as in the frames and his eyes follow the card; he does not look up at the camera.'
        kort = s.get('kortet') or f'The card keeps its size all the way; it is never lifted high in the air. {kortets_utseende(*s["dockrutor"])} {ett_kort}'
        kropp = {
            'name': f'{NAMN}-ny-dealer-{OMG}klipp-{s["nr"]}-{s["namn"]}{t}',
            'what': (f'{vad} Klipp {s["nr"]}, {s["fran"]} till {s["till"]}: Kling 4, {a.upplosning}, {klipp_s} s, ankarbilderna som första och sista bild och dockans film '
                     f'av samma steg som referensfilm ({s["ref"]}, {ref_fps(s)} bilder/s: dockrutorna {s["dockrutor"][0]}–{s["dockrutor"][1]}, med {s["stilla_fore"]} och {s["stilla_efter"]} '
                     f'stilla rutor före och efter till {s["ref_s"]} s).' + (f' Tagning {tagning}.' if tagning > 1 else '')),
            'endpoint': '/v1/image_to_video', 'expectCredits': kling_med_ref(klipp_s, s['ref_s']), 'inputSeconds': s['ref_s'],
            'body': {'model': 'kling_4', 'promptImage': [{'uri': fj(kbild(fran)), 'position': 'first'}, {'uri': fj(kbild(till)), 'position': 'last'}],
                     'referenceVideos': [{'uri': fj(UT / s['ref'])}],
                     'promptText': ('Locked camera, one continuous shot. The man in the first frame makes exactly the movement of the reference video, in its '
                                    'timing, moment by moment, and ends exactly as the last frame shows him. The reference video shows a white mannequin: take '
                                    'only its movement, its timing and where its hands and the card are from it, never its look; his face, hair, clothes and '
                                    f'hands come from the first and last frames. {s["gor"]}{sakta} He holds still at the start and at the end as the reference video '
                                    f'does. {huvud} {kort} {skon[2]} '
                                    'The background and the table are plain, even green with no print. Natural hands with '
                                    'five fingers. No text, no music, no speech.'),
                     'duration': klipp_s, 'ratio': KLING_VAL['ratio']}}
        # (klippets fil bär anropets kännetecken: två olika anrop för samma klipp, till exempel i 720p och i 1080p, sparar aldrig
        # över varandras klipp; steg 7 tar klippet anropet säger, klippets_fil)
        kt = kannetecknat(kropp, p.get('utseende'))
        ut = UT / 'ut' / f'klipp-{s["nr"]}{t}{f"-{kt}" if kt else ""}.mp4'   # (utan kännetecken: lagt under sitt förra namn, och sparat som förut)
        kropp['ut'] = rel(ut)
        kropp['efter'] = (f'klippet sparas som {rel(ut)}; ' + (f'efterarbetet (steg 7) känner bara livebordets kamera och finns inte för en omgång genom {kamerans_ord(kam)}' if annan else
                                                              'steg 7 (--ankarklipp --steg 7) klipper ut steget, lägger dealern på vårt bord och sätter ihop klippen'))
        return kropp

    def filmanrop():
        """En enda film genom ankarbilderna: Kling 4 /v1/image_to_video med den första ankarbilden som första bild, de
        mellanliggande som mellanbilder i ordning och den sista som sista bild (promptImage: exakt en first, högst 8 middle i
        listans ordning och en valfri last; Runways assets/inputs.md, läst 2026-11-29). Utan referensfilm
        (--bara-ankarbilder) är den rörelsens längd i hela sekunder, och takten är filmmodellens egen: mellanbilderna har
        ingen tid. Med hela dockfilmen som referensfilm (--en-film) är den lika lång som referensfilmen och takten dockans;
        priset hänger då på referensfilmens längd, som anropet säger (inputSeconds)."""
        sek = max(KLIPP_S, math.ceil((hela['ref_s'] if hela else (R.get('rorelsens_rutor', R['rutor']) - 1) / FPS) - 1e-9))
        mellan = len(ank) - 2
        if mellan > 8:
            sys.exit(f'{"--en-film" if hela else "--bara-ankarbilder"}: Kling 4 tar högst 8 mellanbilder, ankarna är {len(ank)}')
        # Rörelsen: med referensfilmen är den dockans, ögonblick för ögonblick, och mellanbilderna säger var hon är när
        # dockan står så; utan den går filmen genom bilderna i sin egen takt.
        rorelsen = ('The man in the first frame makes exactly the movement of the reference video, in its timing, moment by moment, and ends exactly as '
                    'the last frame shows him. The reference video shows a white mannequin: take only its movement, its timing and where its hands and '
                    'the card are from it, never its look; his face, hair, clothes and hands come from the frames. The middle frames show him at '
                    f'{("no", "one", "two", "three", "four", "five", "six", "seven", "eight")[mellan]} moments of that same movement, in order: he is in '
                    f'each of them at the moment the mannequin is in that pose, and he does not stop there.{sakta}' if hela else
                    'The man in the first frame makes one continuous movement and ends exactly as the last frame shows him. The middle frames show him '
                    'on the way, in order: he passes through each of them in turn, without stopping there. He moves like a practised dealer, with soft, '
                    'relaxed arms and hands, at an even, unhurried pace.')
        huvud = (f'He looks {blick_i_ord(blick)} at the start and at the end, as the first and last frames show him; in between his head is bowed '
                 'toward the table and his eyes follow the card.' if fran_vilan else
                 'His head stays bowed toward the table as in the frames and his eyes follow the card; he does not look up at the camera.')
        # Kortet i dockans tagning (korten som ett lager): det ligger tills högern är tillbaka vid skon och finns sedan inte, så
        # att filmen slutar som sista bilden, i vilan på tom filt; med flera givar och handen direkt hem bär svansen det sista hem.
        som_ref = 'exactly as in the reference video' if hela else 'as the frames show it'
        if flera:
            korten = (f'Each card lies face up where it was laid, untouched, until his right hand has come back from it to rest in front of him before the next card; '
                      f'from then on it is no longer on the table, {som_ref}. ' + ('The last card stays where it was laid until the end, as the last frame shows him.' if a1k else
                                                                                   'The last card too is gone once his right hand has come back from it, and he ends at rest with no card on the table, as the last frame shows him.'))
        elif fran_vilan and a1k:   # (en giv och handen direkt hem: kortet ligger kvar filmen ut)
            korten = (f'The card he has laid lies face up at its place, untouched and exactly where it landed, for the whole rest of the video, {som_ref}, '
                      'and he ends at rest with that one card on the table, as the last frame shows him.')
        elif fran_vilan:
            korten = (f'The card he has laid lies face up at its place, untouched, until his right hand has come back from it to rest in front of him; from then on '
                      f'no card lies on the table, {som_ref}, and he ends at rest with no card on the table, as the last frame shows him.')
        else:
            korten = ''
        if flera:
            # Flera givar: texten som i de två anrop som lades 2026-11-30 (två givar, Jakobs 5/5, och alla sju platserna), med en
            # sista bild till. Mellanbilderna är första givens; de andra givarna bär referensfilmen ensam.
            if sek > FILM_HOGST:
                sys.exit(f'--en-film: filmen blir {sek} s, och Kling 4 gör högst {FILM_HOGST} s: ta färre givar i filmen')
            rorelsen = ('The man in the first frame makes exactly the movement of the reference video, in its timing, moment by moment, and ends exactly as '
                        f'the last frame shows him: upright at rest with both hands flat on the felt in front of him, about a shoulder width apart, and '
                        + ('the last card he dealt lying face up at its place' if a1k else 'no card on the table')
                        + '. The reference video shows a white mannequin: take only its movement, its timing and where its hands and the cards are '
                        'from it, never its look; his face, hair, clothes and hands come from the frames. The middle frames show him at '
                        f'{TAL[mellan]} moments of the first part of that movement, until the first card lies on the table, in order: he is in each of them at '
                        f'the moment the mannequin is in that pose, and he does not stop there.{sakta}')
            text = (f'Locked camera, one continuous shot. {rorelsen} In order: ' + ' '.join(x['gor'] for x in steg)
                    + f' He looks {blick_i_ord(blick)} at the start and at the end, as the first and last frames show him; in between his head is bowed toward '
                    'the table and his eyes follow the card he is dealing. Each card keeps its size all the way; it is never lifted high in the air. '
                    f'{kortets_utseende(ank[0]["ruta"], ank[-1]["ruta"])} Exactly {antal_kort} cards are dealt, one after the other. {korten} No other card, sheet '
                    f'or object ever appears on the table. {skon[2]} The background and the table are plain, even green with no print. He is the '
                    'same man from the first moment to the last, with the same face, hair and clothes. He has exactly two hands, natural hands with five '
                    'fingers. No text, no music, no speech.')
        else:
            text = (f'Locked camera, one continuous shot. {rorelsen} In order: '
                    + ' '.join(x['gor'] for x in steg) + f' {huvud} The card keeps its size all the way; it is never lifted high in the air. '
                    f'{kortets_utseende(ank[0]["ruta"], ank[-1]["ruta"])} {ett_kort} {korten + " " if korten else ""}{skon[2]} '
                    'The background and the table are plain, even green with no print. He has exactly two hands, natural hands with five '
                    'fingers. No text, no music, no speech.')
        kropp = {
            'name': f'{NAMN}-ny-dealer-{OMG}film',
            'what': (f'{vad} Filmen: Kling 4, {a.upplosning}, {sek} s, {ank[0]["ankare"]} som första bild, {", ".join(b["ankare"] for b in ank[1:-1])} som mellanbilder '
                     f'i ordning och {ank[-1]["ankare"]} som sista bild. '
                     + (f'Hela dockans tagning som referensfilm ({hela["ref"]}, {hela["ref_rutor"]} rutor i {ref_fps(hela)} bilder/s, {hela["ref_s"]:g} s'
                        + (f', med {hela["stilla_fore"]} och {hela["stilla_efter"]} stilla rutor före och efter' if hela['stilla_fore'] or hela['stilla_efter'] else '')
                        + '): takten är dockans.' if hela else 'Ingen referensfilm: takten är filmmodellens egen.')
                     + (f' Mellanbilderna är första givens (plats {platser[0]}); de andra givarna har bara referensfilmen, och sista bilden säger var hon slutar.' if flera else '')),
            'endpoint': '/v1/image_to_video',
            **({'expectCredits': kling_med_ref(sek, hela['ref_s']), 'inputSeconds': hela['ref_s']} if hela else {'expectCredits': anropets_pris({**KLING_VAL, 'duration': sek})}),
            'body': {'model': 'kling_4', 'promptImage': [{'uri': fj(kbild(ank[0])), 'position': 'first'}, *[{'uri': fj(kbild(b)), 'position': 'middle'} for b in ank[1:-1]],
                                                          {'uri': fj(kbild(ank[-1])), 'position': 'last'}],
                     **({'referenceVideos': [{'uri': fj(UT / hela['ref'])}]} if hela else {}),
                     'promptText': text,
                     'duration': sek, 'ratio': KLING_VAL['ratio']}}
        # (filmens fil bär anropets kännetecken: två olika filmer i samma omgång, till exempel en i 720p och en i 1080p, sparar
        # aldrig över varandra)
        kt = kannetecknat(kropp, p.get('utseende'))
        ut = UT / 'ut' / (f'film-{kt}.mp4' if kt else 'film.mp4')   # (utan kännetecken: lagt under sitt förra namn, och sparat som förut)
        kropp['ut'] = rel(ut)
        return {
            **kropp,
            # (Kling 4 ger alltid ljud, och det har haft andetag och ljud som slår i taket: provets kopia görs utan, granskaren 2026-11-30)
            'efter': (f'filmen sparas som {rel(ut)}, och provets kopia görs utan ljud (ffmpeg -i <filmen> -an -c:v copy <kopian>); '
                      + ('den följer dockfilmen i tiden; efterarbetet (steg 7) är skrivet för klippen och finns inte för den' if hela else
                                                         'den har filmmodellens egen takt, och efterarbetet (steg 7) finns inte för den')
                      # (flera givar: hur filmens tid står mot dockans, och hur kortet prövas mot dockans; rörelsen bär ett kort per
                      # ruta i card och de lagda i sekvens.lagda, och verktyget läser card. Prövat på filmen med två givar 2026-11-30.)
                      # (kortet-mot-dockan.ts lägger dockans kort i bilden genom livebordets kamera: en film genom en annan kamera prövar det inte)
                      + (f'. Filmens tid är referensfilmens: dockans ruta (i {FPS} bilder/s) är filmens tid minus {hela["stilla_fore"] / ref_fps(hela):.3f} s (stillheten före), gånger {FPS}. '
                         + (f'Kortet mot dockans går inte att pröva med domen/domare/kortet-mot-dockan.ts: verktyget känner bara livebordets kamera, och filmen är sedd genom {kamerans_ord(kam)}' if annan else
                            'Kortet mot dockans: '
                            f'node domen/domare/kortet-mot-dockan.ts {rel(ut)} --docka {rel(next(UT.glob("dockfilm-*-nyckel.mp4"), UT / "dockfilm-…-nyckel.mp4"))} '
                            f'--rorelse {rel(UT / "rorelse.json")} --efter {hela["stilla_fore"] / ref_fps(hela) + 0.05:.2f} (stillheten före och filmmodellens 0,05 s efter dockan)') if flera and hela else ''))}

    if a.om_klipp and film:
        sys.exit('--om-klipp: omgången är en film genom ankarbilderna, utan klipp')
    if a.om_klipp:
        # Bara nya tagningar av de valda klippen: ankarbilderna, de andra klippens anrop och kostnad.json rörs inte.
        for nr in sorted({int(x) for x in a.om_klipp.split(',')}):
            s = next((x for x in steg if x['nr'] == nr), None)
            if not s:
                sys.exit(f'--om-klipp: klipp {nr} finns inte (klippen är {", ".join(str(x["nr"]) for x in steg)})')
            forra = max((int(m_.group(1) or 1) for f in A.glob(f'klipp-{nr}*.json') if (m_ := re.fullmatch(rf'klipp-{nr}(?:-t(\d+))?\.json', f.name))), default=0)
            kropp = klippanrop(s, forra + 1)
            fil = A / (f'klipp-{nr}-t{forra + 1}.json' if forra else f'klipp-{nr}.json')
            skriv_anrop(fil, kropp, p.get('utseende'))
            print(f'klipp {nr}, tagning {forra + 1}: {rel(fil)}, {kropp["expectCredits"]} krediter; sparas som {kropp["ut"]}', flush=True)
        return
    for s in ([] if film else steg):
        f_ut = 24   # Kling 4 levererar 24 bilder/s (sjunde, åttonde och elfte provet)
        rf = ref_fps(s)
        fore_s, sist_s = s['stilla_fore'] / rf, (s['stilla_fore'] + s['rutor_i_steget'] - 1) / rf   # (stegets början och slut i referensfilmens tid)
        s['levererat'] = {'bilder_per_s': f_ut, 'rutor': max(KLIPP_S, math.ceil(s['ref_s'] - 1e-9)) * f_ut,
                          'steget_i_klippet': [math.ceil(fore_s * f_ut - 1e-9), math.floor(sist_s * f_ut + 1e-9)],
                          'om': (f'Klippet följer referensfilmen i tiden: klippets tid t (s) är referensfilmens. Steget är dockrutorna {s["dockrutor"][0]}–{s["dockrutor"][1]}, '
                                 f'i referensfilmen rutorna {s["stilla_fore"]}–{s["stilla_fore"] + s["rutor_i_steget"] - 1} vid {rf} bilder/s, och i klippet tiden '
                                 f'{fore_s:.3f}–{sist_s:.3f} s; vid {f_ut} bilder/s klippets rutor {math.ceil(fore_s * f_ut - 1e-9)}–{math.floor(sist_s * f_ut + 1e-9)}. '
                                 + (f'Klippets ruta k är dockruta {s["dockrutor"][0]} + (k / {f_ut} - {fore_s:.3f}) x {FPS}. ' if fart == 1 else
                                    f'Dockan spelar i farten {fart:g}: dockrutorna här är rörelsens, i dockfilmen rutorna {s["filmrutor"][0]}–{s["filmrutor"][1]}. '
                                    f'Klippets ruta k är dockfilmens ruta {s["filmrutor"][0]} + (k / {f_ut} - {fore_s:.3f}) x {FPS}, och rörelsens ruta är den gånger {fart:g}. ')
                                 + 'Filmmodellen gör rörelsen '
                                 f'något senare än referensfilmen (Kling 4 cirka 0,1 s): steg 7 mäter hur mycket i det levererade klippet och klipper där.')}
        anrop[f'klipp-{s["nr"]}'] = klippanrop(s)
    if film:
        anrop['film'] = filmanrop()
    for f in A.glob('*.json'):
        f.unlink()
    for namn, kropp in anrop.items():
        skriv_anrop(A / f'{namn}.json', kropp, p.get('utseende'))
    filmer = [n_ for n_ in anrop if n_.startswith('klipp') or n_ == 'film']
    bilderna = sum(k['expectCredits'] for n_, k in anrop.items() if n_ not in filmer)
    klippen = sum(anrop[n_]['expectCredits'] for n_ in filmer)
    summa = {'ankarbilder': bilderna, 'stillbilder': bilderna, 'klipp': klippen, 'A_kling4': klippen, 'A_alla': bilderna + klippen}
    antal = ANTAL[len(filmer)] if len(filmer) < len(ANTAL) else str(len(filmer))
    per_klipp = (f'filmen {klippen} ({anrop["film"]["body"]["duration"]} s, ingen referensfilm)' if bara else
                 f'filmen {klippen} ({anrop["film"]["body"]["duration"]} s, hela dockans tagning {hela["ref_s"]:g} s som referensfilm)' if hela else
                 ', '.join(f'klipp {s["nr"]} {anrop["klipp-%d" % s["nr"]]["expectCredits"]} (referensfilmen {s["ref_s"]} s)' for s in steg))
    # Ankarbildernas anrop först och för sig: en ankarbild ska vara sedd innan den används i ett betalt klipp.
    bildordning = ('a23', 'a3', 'a2m', 'a1', 'a1-igen', 'a23-kort', 'a1-kort')   # (var och en är en ändring av en tidigare i raden)
    # Flera givar: vad filmen kostar i den andra upplösningen också, så att valet syns (pristabellens två rader för Kling 4).
    i_upplosning = ({u: anropets_pris({'model': 'kling_4', 'ratio': f'auto_{u}', 'duration': anrop['film']['body']['duration'], 'referenceVideos': [None]}, in_s=hela['ref_s'])
                     for u in ('720p', '1080p')} if flera and hela else None)
    ordning = [*(x for x in bildordning if x in anrop), *filmer]
    # (ankarbilder som är beställda i en tidigare omgång men inte gjorda: deras anrop där läggs först, i samma ordning)
    forst = sorted(set(VANTAR.values()), key=lambda f_: bildordning.index(Path(f_).stem) if Path(f_).stem in bildordning else len(bildordning))
    # (det de kostar står för sig, forst, och med omgångens egna anrop i hela: det hela sekvensen kostar; A_alla är omgångens
    # egna. Granskaren 2026-11-30 fann 178 sagt där 202 gällde)
    if forst:
        summa['forst'] = sum(json.loads((CASINO / f_).read_text(encoding='utf-8'))['expectCredits'] for f_ in forst)
        summa['hela'] = summa['A_alla'] + summa['forst']
    varifran = lambda b: ('biblioteket' if bildens(b)['ankare'] in lib else 'en tidigare omgång' if gjord.get(bildens(b)['ankare']) else 'den här omgången')
    (A / 'kostnad.json').write_text(json.dumps({
        'krediter': summa,
        'om': (f'Runways krediter (0,01 dollar styck). Ankarbilderna (GPT Image 2.6 Sunburst, 2560:1440): A2.3 {kostnad("start")}, de andra '
               f'{kostnad("andring")} styck' + (f', A1 med porträttet som tredje bild {anropets_pris({**BILD, "referenceImages": [None] * 3})}' if a1 else '')
               + f', en gång per person och kamera: de som finns i personens bibliotek ({rel(BIBLIOTEKET / a.person)}/{registrets_kamera(kam)}.json) med samma bord, samma grundmin '
               '(' + GRUNDMIN['namn'] + ') och gjorda efter samma ruta av dockan tas därifrån (bibliotek säger vad varje prövad bild fann), och de som är gjorda eller '
               'beställda i en tidigare omgång med samma dockruta därifrån. Korten är ett lager i dockans tagning: ankarbilderna har inga liggande kort, utom det som just har landat. '
               + (f'Flera givar (plats {pa_plats}): ankarbilderna är första givens, och filmens sista bild är vilan'
                  + (f' med det sista kortet, som handen gick direkt hem från (en ändring av A1): {kostnad("andring")}. ' if a1k else ' igen, samma bild som den första. ')
                  + f'Filmen i 720p {i_upplosning["720p"]} och i 1080p {i_upplosning["1080p"]} (--upplosning; anropet är skrivet i {a.upplosning}). ' if i_upplosning else '')
               + (f'En film genom ankarbilderna: Kling 4, {a.upplosning}, utan referensfilm: {per_klipp}. Det är listpriset (per sekund, avrundat uppåt; '
                  f'pristabellen i {rel(PRISFIL)}): Runway kan dra mindre, aldrig mer.' if bara else
                  f'En film med alla stadier: Kling 4, {a.upplosning}, lika lång som referensfilmen, som är hela dockans tagning i {ref_fps(hela)} bilder/s: {per_klipp}. Det är listpriset (per sekund ut plus '
                  f'per sekund av det längre av infilm och utfilm, avrundat uppåt; pristabellen i {rel(PRISFIL)}): Runway kan dra mindre, aldrig mer.' if hela else
                  f'Varje klipp: Kling 4, {a.upplosning}, lika långt som stegets egen referensfilm i {ref_fps(steg[0])} bilder/s (minst {KLIPP_S} s): {per_klipp}. Det är listpriset (per sekund ut plus per sekund av det längre av '
                  f'infilm och utfilm, avrundat uppåt; pristabellen i {rel(PRISFIL)}): Runway kan dra mindre, aldrig mer. {"Sekvensen från vilan till vilan" if fran_vilan else "En giv"}: {antal} klipp, '
                  f'{klippen} krediter, och de ankarbilder som inte finns.')),
        # (genom en annan kamera: den senaste tidigare omgången genom samma kamera, eller ingen)
        'forra_omgangen': ({'mapp': rel(FORRA) if not annan else next((rel(d) for d in tidigare_omgangar(kam)), None), **JAMFORT} if JAMFORT else None),
        'bibliotek': {'register': f'{rel(BIBLIOTEKET / a.person)}/{registrets_kamera(kam)}.json', 'grundmin': GRUNDMIN['namn'], **FANN},
        **({'kamera': {'namn': kam, 'om': f'Omgången är filmad genom {kamerans_ord(kam)} (standarden/kameror.ts platsensKamera), inte livebordets: ankarbilderna är den '
                                          'kamerans egna och tas bara ur dess bibliotek och ur en tidigare omgång genom samma kamera. Efterarbetet (steg 7) och '
                                          'domen/domare/kortet-mot-dockan.ts känner bara livebordets kamera och finns inte för den.'}} if annan else {}),
        'kalla': {'given': kalla, 'standard': standardgiven(), 'variant': kalla != standardgiven(),
                  'om': f'Givens källa: {kalla.capitalize()}s giv' + (' (standardgiven)' if kalla == standardgiven() else f' (en variant till {standardgiven().capitalize()}s, standardgiven)')
                        + '. När källan byts: vilan (A1) och redo vid skon (A2.3) är samma ställning för alla källor, så deras ankarbilder tas ur biblioteket eller en tidigare omgång; '
                          'handbytet (A2M) är ett per källa och landningen (A3PnC1) är källans egen, så de görs nya där dockans ruta är en annan. Dockans ruta för varje ankare jämförs '
                          'bild mot bild med den som bibliotekets bild gjordes efter och med de tidigare omgångarnas (bibliotek och forra_omgangen säger vad jämförelsen fann).',
                  'per_kalla': [b['ankare'] for b in ank if b['ankare'] == 'A2M' or b['ankare'].startswith('A3')],
                  'ankarbilder': {'nya': [b['ankare'] for b in ank if ny(b)], 'ur_biblioteket': [b['ankare'] for b in ank if b['ankare'] in lib],
                                  'ur_tidigare_omgang': [b['ankare'] for b in ank if gjord.get(b['ankare'])]}},
        'ankarbilder': {b['ankare']: {'dockruta': b['ruta'], 'schema': b['schema'], 'bord': b['bord'], 'docka': rel(UT / b['fil']), 'bild': rel(bild(b)), 'kbild': rel(kbild(b)), 'ur': varifran(b),
                                      **({'bibliotek': lib[bildens(b)['ankare']]['id']} if bildens(b)['ankare'] in lib else {}),
                                      **({'samma_som': samma_som[b['ankare']]} if b['ankare'] in samma_som else {}),
                                      'gjord': bild(b).is_file() and bildens(b)['ankare'] not in VANTAR,
                                      **({'bestalld_i': VANTAR[b['ankare']]} if b['ankare'] in VANTAR else {})} for b in ank},
        'ordning': ordning,
        'anrop': [{'ordning': i, 'fil': rel(A / f'{x}.json'), 'namn': anrop[x]['name'], 'sort': 'film' if x == 'film' else 'klipp' if x in filmer else 'ankarbild',
                   'vad': anrop[x]['what'], 'krediter': anrop[x]['expectCredits'], 'ut': anrop[x]['ut']} for i, x in enumerate(ordning, 1)],
        **({'laggs_forst': forst} if forst else {}),
        **({'givar': platser, 'upplosning': a.upplosning, 'filmen_i': i_upplosning} if i_upplosning else {}),
        'klippen': steg,
        'lagg': (f'node filmen/runway-api.ts place <anrop.json> från repots rot (inom fullmakten i filmen/fullmakt.json), i ordningen ovan'
                 + (f', efter ankarbildernas anrop i den tidigare omgången ({", ".join(forst)})' if forst else '') + '; varje '
                 f'bild sparas där anropets "ut" säger, och skalad till 1728 x 972 som k-<namn>.png bredvid (som elfte provet); varje klipp där dess "ut" säger. '
                 f'En ny ankarbild som är hämtad och sedd sparas i personens bibliotek: python personen/ny_dealer.py {a.person} --ankarklipp --steg 6 --till-biblioteket'
                 f'{" --prov " + a.prov if a.prov else ""}{" --omgang " + a.omgang if a.omgang else ""}. '
                 + ('Efterarbetet (steg 7) finns inte för en film utan referensfilm.' if bara else
                    'Efterarbetet (steg 7) är skrivet för klippen och finns inte för en enda film.' if hela else
                    f'Efterarbetet (steg 7) känner bara livebordets kamera och finns inte för en omgång genom {kamerans_ord(kam)}.' if annan else
                    f'Sedan, gratis: python personen/ny_dealer.py {a.person} --ankarklipp --steg 7 {"--prov " + a.prov if a.prov else ""} {"--omgang " + a.omgang if a.omgang else ""}'.strip()))},
        ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'anropen i {rel(A)}: ankarbilderna {bilderna}, ' + ('en film genom ankarbilderna' if bara else 'en film med alla stadier' if hela else f'{antal} klipp')
          + f' {klippen} ({per_klipp}), allt {bilderna + klippen} krediter', flush=True)
    for b in ank:
        print(f'  {b["ankare"]}: ' + (f'ur biblioteket ({lib[bildens(b)["ankare"]]["id"]})' if bildens(b)['ankare'] in lib else
                                     f'samma bild som {samma_som[b["ankare"]]}' if b['ankare'] in samma_som else
                                     f'ur en tidigare omgång ({rel(gjord[b["ankare"]])})' if gjord.get(b['ankare']) else 'ny, anropet skrivet'), flush=True)
        for x in FANN.get(b['ankare'], {}).get('provade', []):
            print(f'    biblioteket {x["id"]}: {x["fann"]}', flush=True)
    for anropet in forst:
        print(f'  läggs först (ankarbild i en tidigare omgång, inte gjord än): {anropet}', flush=True)
    if forst:
        print(f'  med dem kostar hela sekvensen {summa["hela"]} krediter', flush=True)
    for vad_, j in JAMFORT.items():
        print(f'  {vad_}: {j}', flush=True)


def spara_i_biblioteket():
    """--till-biblioteket: omgångens egna ankarbilder, de som den här omgången beställde (anrop/kostnad.json ankarbilder ur
    "den här omgången") och som är hämtade, i personens bibliotek för kameran (filmen/bibliotek/<person>/<kamera>/, i Git):
    bilden under sitt id (anropets namn utan dockans), dockans ruta som den gjordes efter bredvid (<id>.docka.png), och en rad
    i registret (lagret/filmregister.ts sparaAnkarbild, under registrets lås och prövning) med ankaret, bordet, grundminen,
    liggarens order och krediterna. Körs när bilderna är sedda (Jakob 2026-12-03: ankarbilderna görs i beställningen så att
    framtida sekvenser kan beställas genom dem): nästa beställning tar dem därifrån. Ett anrop som liggaren inte har är
    inte lagt, och dess bild sparas inte."""
    k_fil = UT / 'anrop' / 'kostnad.json'
    if not k_fil.is_file():
        sys.exit(f'--till-biblioteket: {rel(k_fil)} finns inte: kör steg 5-6 med --ankarklipp först')
    K = json.loads(k_fil.read_text(encoding='utf-8'))
    R = json.loads((UT / 'dockans-rutor.json').read_text(encoding='utf-8'))
    kam = R.get('kamera', 'spel')
    min_ = (K.get('bibliotek') or {}).get('grundmin', GRUNDMIN['namn'])
    valda = None if a.till_biblioteket == 'alla' else set(a.till_biblioteket.split(','))
    anropen = {x['ut']: x for x in K.get('anrop', []) if x.get('sort') == 'ankarbild'}
    lagda = {}
    try:
        ordrar = json.loads((huvudkopian(CASINO) / '.runtime' / 'runway-api' / 'ledger.json').read_text(encoding='utf-8-sig')).get('orders', [])
        lagda = {o['name']: o for o in ordrar if isinstance(o, dict) and isinstance(o.get('name'), str)}
    except (OSError, ValueError, AttributeError):
        pass
    mapp = i_mappen(BIBLIOTEKET, a.person, registrets_kamera(kam))
    sparade = []
    for ankare, x in K.get('ankarbilder', {}).items():
        if x.get('ur') != 'den här omgången' or x.get('samma_som') or (valda and ankare not in valda and x.get('schema') not in valda):
            continue
        anropet, bild_ = anropen.get(x['bild']), CASINO / x['bild']
        if not anropet or not bild_.is_file():
            print(f'  {ankare}: inte hämtad än ({x["bild"]} finns inte)' if anropet else f'  {ankare}: inget anrop i omgången gör {x["bild"]}', flush=True)
            continue
        if anropet['namn'] not in lagda:
            print(f'  {ankare}: {anropet["namn"]} står inte i liggaren, så bilden är inte gjord av ett lagt anrop: den sparas inte', flush=True)
            continue
        rid = anropet['namn'].removeprefix(f'{NAMN}-')
        fil, docka = i_mappen(mapp, f'{rid}.png'), i_mappen(mapp, f'{rid}.docka.png')
        mapp.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(bild_, fil)
        shutil.copyfile(CASINO / x['docka'], docka)
        rad = {'slag': 'ankarbild', 'id': rid, 'ankare': x['schema'], 'fil': rel(fil), 'sha256': filens_sha256(fil), 'order': anropet['namn'],
               'krediter': anropet['krediter'], 'bord': x['bord'], 'docka': rel(docka), 'min': min_}
        tmp = i_mappen(UT, 'anrop') / f'till-biblioteket-{rid}.json'
        tmp.write_text(json.dumps(rad, ensure_ascii=False), encoding='utf-8')
        r = kor(['node', 'lagret/filmregister.ts', 'spara-ankarbild', a.person, registrets_kamera(kam), rel(tmp)], fanga=True)
        tmp.unlink(missing_ok=True)
        if r.returncode:
            sys.exit(f'--till-biblioteket: registret skrevs inte för {ankare}')
        sparade.append(f'{ankare} ({rid})')
    print(f'i biblioteket {rel(mapp)}/: ' + (', '.join(sparade) if sparade else 'inget nytt (omgångens egna ankarbilder är inte hämtade, eller togs redan ur biblioteket)'), flush=True)


def rorelse_i_film(film):
    """Hur mycket bilden rör sig i en film, ruta för ruta: medelskillnaden mot rutan före över bordets del av bilden (de
    nedre 60 procenten, där händerna, kortet och skon är; huvudets små rörelser räknas inte), läst liten och grå. Ger
    bildtakten och talen (det första är 0)."""
    B_, H_ = 160, 90
    mat = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'json', str(film)],
                                    capture_output=True, text=True, check=True, **BARN).stdout)
    tal, namn_ = mat['streams'][0]['r_frame_rate'].split('/')
    ra = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(film), '-vf', f'scale={B_}:{H_}:flags=area,format=gray', '-f', 'rawvideo', '-'],
                        capture_output=True, check=True, **BARN).stdout
    n, fran = len(ra) // (B_ * H_), int(H_ * 0.4) * B_
    rutor = [ra[i * B_ * H_ + fran:(i + 1) * B_ * H_] for i in range(n)]
    return float(tal) / float(namn_), [0.0] + [sum(abs(x - y) for x, y in zip(rutor[i], rutor[i - 1])) / len(rutor[i]) for i in range(1, n)]


def forskjutning(klipp, ref):
    """Hur mycket senare klippet gör referensfilmens rörelse, i sekunder, och hur lika rörelserna då är (0–1). Kling 4 följde
    2026-11-27 dockans film cirka 0,1 s efter i alla tre klippen, så att ett steg klippt på referensfilmens egna tider
    tappade rörelsens slut. Förskjutningen är den där klippets rörelse, ruta för ruta, stämmer bäst med referensfilmens;
    båda läses på ett gemensamt tidsnät, utan sitt eget brus (medianen)."""
    N = 240   # tidsnätets steg per sekund

    def pa_natet(film):
        f, E = rorelse_i_film(film)
        golv = sorted(E)[len(E) // 2]
        return [max(0.0, E[min(len(E) - 1, math.ceil(i / N * f - 1e-9))] - golv) for i in range(int((len(E) - 1) / f * N) + 1)]
    K, Rf = pa_natet(klipp), pa_natet(ref)

    def likhet(d):   # (klippets tid t + d mot referensfilmens tid t)
        par = [(K[i + d], Rf[i]) for i in range(len(Rf)) if 0 <= i + d < len(K)]
        kk, rr = sum(x * x for x, _ in par), sum(y * y for _, y in par)
        return sum(x * y for x, y in par) / math.sqrt(kk * rr) if kk and rr else 0.0
    d = max(range(-N // 4, N // 2 + 1), key=likhet)
    return d / N, likhet(d)


def steg_efter(prov=False):
    """Efterarbetet, gratis, när klippen är levererade (där deras anrop säger, klippets_fil): stegen tas ur klippens stillhet och
    sätts ihop till hela given i grönt, och dealern läggs på vårt bord med vår sko och vårt kort, hela given som en tagning
    (filmen/efterarbete/lagg-pa-bord.ts, plattorna i filmen/efterarbete/plattor/, en takt som säger vilken dockruta varje
    filmruta är; skon mäts i handbytets ruta, där ingen hand är vid den).

    Filmens rutor är klippens egna: inga upprepas och inga räknas fram. Filmen går i klippens bildtakt (Kling 4: 24
    bilder/s), och filmruta j är dockans tid j x 30 / bildtakten rutor (var 1,25:e dockruta), tagen ur det steg som har den
    dockrutan; inom ett steg är två filmrutor i rad två klipprutor i rad. Klippets tid är referensfilmens, så mycket senare
    som klippet gör rörelsen (forskjutning). Förut lades klippen om till dockans 30 bilder/s genom att var femte ruta
    upprepades, och domaren fällde det 2026-11-27: "ett jämnt hack sex gånger i sekunden", samma slags konstiga tempo som
    Jakob såg i en persons film. prov: referensfilmerna i klippens ställe (verktyget prövat utan något betalt).

    Stegen räknas i dockfilmens rutor (stegets filmrutor; i hel fart är de rörelsens egna, dockrutor). I en omgång där
    dockan spelar i en annan fart (--fart) är rörelsens ruta dockfilmens gånger farten, och det är rörelsens ruta som
    takten säger till lagg-pa-bord.ts, som ritar kortet ur rörelsen."""
    R = json.loads((UT / 'dockans-rutor.json').read_text(encoding='utf-8'))
    if R.get('lage') != 'ankarklipp':
        sys.exit('steg 7: omgångens rutor är inte gjorda med --ankarklipp')
    if R.get('kamera', 'spel') != 'spel':
        sys.exit(f'steg 7: omgången är filmad genom {kamerans_ord(R["kamera"])}; efterarbetet (filmen/efterarbete/lagg-pa-bord.ts) lägger dealern på vårt bord och '
                 'ritar kortet som livebordets kamera ser dem, och finns inte för en annan kamera')
    if R.get('bara_ankarbilder'):
        sys.exit('steg 7: omgången är en film genom ankarbilderna utan referensfilm; den har filmmodellens egen takt, och efterarbetet finns inte för den')
    if R.get('en_film'):
        sys.exit('steg 7: omgången är en enda film med alla stadier; efterarbetet är skrivet för klippen och finns inte för den')
    fart = R.get('fart', 1)                                    # dockans fart i dockfilmen (omgångens, inte kommandots)
    i_filmen = lambda s_: s_.get('filmrutor', s_['dockrutor'])   # stegets rutor i dockfilmen
    E = i_mappen(UT, 'efter-prov' if prov else 'efter')   # (på verklig plats i omgången)
    E.mkdir(parents=True, exist_ok=True)
    PLATTOR = CASINO / 'filmen' / 'efterarbete' / 'plattor'
    platta, sko = PLATTOR / 'platta-bord-ensamt.png', PLATTOR / 'platta-bord-med-sko.png'
    steg = R['steg']
    klippen = [UT / s['ref'] if prov else klippets_fil(s['nr']) for s in steg]
    saknas = [rel(k) for k in klippen if not k.exists()]
    if saknas:
        print('steg 7: klippen saknas (inget är beställt än?): ' + ', '.join(saknas), flush=True)
        return
    matt = []
    for s, klipp in zip(steg, klippen):
        m_ = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate:format=duration', '-of', 'json', str(klipp)],
                                       capture_output=True, text=True, check=True, **BARN).stdout)
        tal, namn_ = m_['streams'][0]['r_frame_rate'].split('/')
        senare, likt = forskjutning(klipp, UT / s['ref'])
        matt.append({'takt': m_['streams'][0]['r_frame_rate'], 'f': float(tal) / float(namn_), 'D': float(m_['format']['duration']), 'rutor': rakna(klipp),
                     'senare': senare, 'likt': likt, 'S': s['stilla_fore'] / s.get('ref_fps', FPS) + senare})
    f = matt[0]['f']
    if any(abs(m['f'] - f) > 0.01 for m in matt):
        sys.exit('steg 7: klippen har olika bildtakt: ' + ', '.join(f'{m["f"]:.2f}' for m in matt))
    per = FPS / f                                             # dockrutor per filmruta
    forsta = i_filmen(steg[0])[0]                              # (dockfilmens ruta där det första steget börjar: 0)
    # Var stegets första ruta i referensfilmen ligger i dockfilmens tid (s): sändfilmens ruta (24 bilder/s, jämnt över samma
    # tagning) där referensfilmen är skuren ur den, högst en halv ruta från dockfilmens; en omgång från före den: dockfilmens.
    sand = R.get('sandfilm')
    t0 = lambda s_: (s_['sandrutor'][0] * (R['rutor'] - 1) / ((sand['rutor'] - 1) * FPS) if sand and 'sandrutor' in s_ else i_filmen(s_)[0] / FPS)
    J = int(math.floor((i_filmen(steg[-1])[1] - forsta) / per + 1e-9)) + 1   # filmens rutor: dockans tid 0, per, 2 per … till sista stegets sista ruta
    val = [[] for _ in steg]                                  # klipprutorna per steg, i ordning
    for j in range(J):
        d = forsta + j * per
        i = next((k for k, s in enumerate(steg) if d < i_filmen(s)[1] - 1e-9), len(steg) - 1)   # (ankarrutan hör till steget som börjar där)
        # stegets första filmruta är klipprutan närmast dess tid; sedan klipprutorna i rad
        n = val[i][-1] + 1 if val[i] else round((matt[i]['S'] + d / FPS - t0(steg[i])) * f)
        val[i].append(min(max(n, 0), matt[i]['rutor'] - 1))
    gjorda = []
    for s, klipp, m, rutor in zip(steg, klippen, matt, val):
        gron = E / f'gron-{s["nr"]}.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(klipp), '-vf', f'trim=start_frame={rutor[0]}:end_frame={rutor[-1] + 1},setpts=PTS-STARTPTS',
                        '-r', m['takt'], '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', '-an', str(gron)], check=True, **BARN)
        L = rakna(gron)
        gjorda.append({'nr': s['nr'], 'klipp': rel(klipp), 'bilder_per_s': round(m['f'], 3), 'langd_s': round(m['D'], 3), 'klipprutor': [rutor[0], rutor[-1]],
                       'senare_an_dockan_s': round(m['senare'], 3), 'rorelsens_likhet': round(m['likt'], 2), 'rutor_i_steget': L, 'dockrutor': s['dockrutor'],
                       'gron': gron.name})
        print(f'klipp {s["nr"]}: {m["f"]:.2f} bilder/s, {m["D"]:.2f} s; rörelsen {m["senare"]:+.3f} s mot dockans (likhet {m["likt"]:.2f}); '
              f'klippets rutor {rutor[0]}–{rutor[-1]}, {L} rutor för dockfilmens {i_filmen(s)[0]}–{i_filmen(s)[1]}', flush=True)
        # (rörelsens likhet: åtta klipp som höll hade 0,96–0,98; klippet där Kling ritade ett extra kort på filten hade 0,73)
        if L != len(rutor) or len(set(rutor)) != len(rutor) or m['likt'] < 0.85:
            print(f'  OBS klipp {s["nr"]}: ' + ('klippets rörelse liknar inte referensfilmens (något rör sig i bilden som inte rör sig hos dockan): se på klippet innan filmen visas' if m['likt'] < 0.85 else
                                               f'{L} rutor ur klippet, väntade {len(rutor)} olika (klippet är för kort för steget)'), flush=True)
    # Hela given i grönt: stegen efter varandra.
    gron_hela = E / 'given-i-gront.mp4'
    filer = [E / g['gron'] for g in gjorda]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *sum((['-i', str(x)] for x in filer), []), '-filter_complex',
                    ''.join(f'[{i}:v]' for i in range(len(filer))) + f'concat=n={len(filer)}:v=1:a=0[ut]', '-map', '[ut]', '-r', matt[0]['takt'],
                    '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', str(gron_hela)], check=True, **BARN)
    hela = rakna(gron_hela)
    # Vilken dockruta varje filmruta är (lagg-pa-bord.ts --takt): jämnt, per dockrutor per filmruta.
    takt = E / 'takt.json'
    per_r = per * fart                                         # rörelsens rutor per filmruta
    takt.write_text(json.dumps({'om': f'Hela given ur de {len(gjorda)} klippen i klippens egen bildtakt ({f:g} bilder/s): filmruta j är dockruta j x {per_r:g} '
                                      '(ny_dealer.py --ankarklipp --steg 7).', 'film': gron_hela.name, 'bilder_per_s': f, 'dockrutor_per_filmruta': per_r,
                                'ankare': [{'dockruta': forsta * fart, 'filmruta': 0}, {'dockruta': forsta * fart + (hela - 1) * per_r, 'filmruta': hela - 1}]},
                               ensure_ascii=False, indent=1), encoding='utf-8')
    # Dealern på vårt bord med vår sko och vårt kort, hela given som en tagning: dess första ruta är redo vid skon, där
    # dealerns färger mäts, och i handbytets ruta är ingen hand vid skon, så där mäts filmens stilla sko.
    skoruta = min(hela - 1, round((R['tider']['meet'] - forsta * fart) / per_r))
    bord = E / 'given-pa-bordet.mp4'
    for x in [bord, *E.glob('bord-*.mp4'), *E.glob('takt-*.json')]:   # (också det första sättets filer, ett klipp i taget)
        x.unlink(missing_ok=True)
    # (rörelsen omgången är filmad efter, rorelse.json; en omgång från före 2026-11-27 kväll har ingen egen och tar lyftet)
    rorelse = UT / 'rorelse.json' if (UT / 'rorelse.json').exists() else giv_fil()
    r = kor(['node', 'filmen/efterarbete/lagg-pa-bord.ts', rel(gron_hela), '--platta', rel(platta), '--egen-sko', rel(sko), '--sko-ruta', skoruta,
             '--docka', rel(rorelse), '--takt', rel(takt), *(['--rygg-ur-filmen'] if R.get('rygg') == 'rod' else []), '--ut', rel(bord)], fanga=True)
    fel = None if r.returncode == 0 and bord.exists() else (r.stdout.strip().splitlines() or ['föll'])[-1][:300]
    given = gron_hela if fel else bord
    (E / 'efter.json').write_text(json.dumps({'om': 'Efterarbetet (ny_dealer.py --ankarklipp --steg 7)' + (': PROV med referensfilmerna i klippens ställe' if prov else ''),
                                              'klippen': gjorda, 'gron': gron_hela.name, 'takt': takt.name, 'sko_ruta': skoruta, 'rorelse': rel(rorelse),
                                              **({'bord_fel': fel} if fel else {'bord': bord.name}), 'given': given.name, 'rutor': hela, 'bilder_per_s': f,
                                              'dockrutor_per_filmruta': per_r, 'dockans_rutor': R['rutor'], **({'fart': fart} if fart != 1 else {})}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'given: {rel(given)} ({hela} rutor i {f:g} bilder/s, {hela / f:.2f} s; dockans film {R["rutor"]} rutor, {R["rutor"] / FPS:.2f} s)'
          + (f'; lagg-pa-bord.ts föll: {fel}' if fel else ''), flush=True)


# ------------------------------------------------------------------------------------------------ läget

def lage_bilder():
    """Standardbilderna (steg 0) i läget: vilka som finns, och när någon saknas vad steg 0 kostar ur källfotona, eller vad
    som är kvar att lägga av anropen det har skrivit. Säger också när kroppen i bilderna inte är mätt ur ett foto. Raden
    börjar inte som stegens rader (finns/SAKNAS): studions sida Avatarer räknar dem (personen/personer.ts STEPS)."""
    finns = {sort: standardbilden(sort) for sort, _ in STANDARD}
    saknas = [namn for sort, namn in STANDARD if not finns[sort]]
    foton = kallfotona()[0][:KALLFOTON_HOGST]
    k = STD / 'anrop' / 'kostnad.json'
    skrivet = json.loads(k.read_text(encoding='utf-8')) if k.exists() else None
    gissad = ('; kroppen i dem är bildmodellens gissning, inte mätt ur ett foto (källfotona visar bara ansiktet)'
              if skrivet and skrivet.get('kroppen_matt_ur_foto') is False else '')
    if not saknas:
        print(f'  standardbilderna: alla tre på plats ({", ".join(f.name for f in finns.values())}){gissad}')
        return
    rad = f'  standardbilderna: {", ".join(saknas)} är inte gjorda'
    if skrivet and skrivet.get('anrop'):
        kvar = [x for x in skrivet['anrop'] if not (CASINO / x['ut']).exists()]
        rad += (f'; steg 0 har skrivit anropen ({rel(k.parent)}/): {skrivet["krediter"]["standardbilder"]} krediter, kvar att lägga '
                f'{sum(x["krediter"] for x in kvar)} krediter ({", ".join(Path(x["fil"]).stem for x in kvar) or "inget"}){gissad}')
    elif foton and PRISFIL.exists():
        # (referensbilderna som steg_bilder: porträttet ur fotona, helfiguren ur porträttet och fotona, eller bara det största
        # av dem när de bara visar ansiktet, halvfiguren ur porträttet och helfiguren)
        ref = {'portratt': len(foton), 'helfigur': 2 if a.bara_ansiktet else len(foton) + 1, 'halvfigur': 2}
        pris = sum(anropets_pris({**STD_BILD, 'referenceImages': [None] * ref[sort]}) for sort, _ in STANDARD if not finns[sort])
        rad += (f'; {len(foton)} källfoton i {rel(KALLA)}/: steg 0 (--steg 0) skriver anropen som gör dem, {pris} krediter ({pris / 100:.2f} dollar)'
                + ('; fotona visar bara ansiktet (--bara-ansiktet), så kroppen blir bildmodellens gissning, inte mätt ur ett foto' if a.bara_ansiktet else
                   '. Visar fotona bara ansiktet (--bara-ansiktet) är kroppen bildmodellens gissning, inte mätt ur ett foto'))
    else:
        rad += f'; inga källfoton i {rel(KALLA)}/ att göra dem ur'
    print(rad)


def lage():
    rorelser = sorted(f.stem for f in DATA.glob(f'lyft-{NAMN}-*.json'))
    rader = [('personens mått', PFIL), ('ritningen av mätningen', ARB / 'matning.png'), ('dockan', MODELL),
             ('dockan i systemet', PERSONDOCKOR if NAMN in las_persondockor() else None),
             ('samlingen', SAMLING), ('givens rörelse', giv_fil() if giv() else None),
             ('dockfilmen', next(UT.glob('dockfilm-*-nyckel.mp4'), None) if UT.exists() else None),
             ('rutorna', UT / 'dockans-rutor.json'), ('anropen', UT / 'anrop' / 'kostnad.json')]
    print(f'\nLÄGET för {a.person} (dockan {NAMN}, grunddockan skalad efter personen):')
    lage_bilder()
    for vad, f in rader:
        print(f'  {"finns  " if f and Path(f).exists() else "SAKNAS "} {vad}' + (f': {rel(f)}' if f and Path(f).exists() else ''))
    if rorelser:
        print(f'  rörelserna: {", ".join(rorelser)}')
    if KROPPSPROV.exists():   # (kroppsprovets svar från steg 4: håller rörelserna för den här kroppen?)
        _h = json.loads(KROPPSPROV.read_text(encoding='utf-8')).get('harda', [])
        print('  kroppsprovet: ' + ('inga hårda fel' if not _h else f'HÅRDA FEL i {len({x["rorelse"] for x in _h})} rörelser ({", ".join(sorted({x["rorelse"] for x in _h}))}; '
                                     f'steg 5-6 stannar utan --trots-kroppen när en av dem filmas): {_h[0]["ord"]}'))
    k = UT / 'anrop' / 'kostnad.json'
    if k.exists():
        s = json.loads(k.read_text(encoding='utf-8'))['krediter']
        # (ett anrop som säger var dess resultat sparas, "ut", är lagt och hämtat när filen finns där; av ett klipps tagningar
        # räknas bara den senaste, eftersom en underkänd tagning är ersatt och dess fil borttagen)
        senaste = {}
        for f in sorted((UT / 'anrop').glob('*.json')):
            if f.name == 'kostnad.json':
                continue
            m_ = re.fullmatch(r'(klipp-\d+)(?:-t(\d+))?\.json', f.name)
            nyckel, tagning = (m_.group(1), int(m_.group(2) or 1)) if m_ else (f.name, 1)
            if nyckel not in senaste or tagning > senaste[nyckel][0]:
                senaste[nyckel] = (tagning, json.loads(f.read_text(encoding='utf-8')))
        med_ut = [x for _, x in senaste.values() if x.get('ut')]
        kvar = [x for x in med_ut if not (CASINO / x['ut']).exists()]
        print(f'  de betalda stegen: stillbilderna {s["stillbilder"]} krediter, sedan film A (Kling 4) {s["A_kling4"]}, med bilderna {s["A_alla"]} krediter '
              f'({s["A_alla"] / 100:.2f} dollar)' + (f'; eller B (Aleph 2) {s["B_aleph2"]}, båda {s["bada"]}' if 'B_aleph2' in s else '')
              + (f'; med bilderna en tidigare omgång beställde och som läggs först ({s["forst"]}) allt {s["hela"]} krediter' if 'hela' in s else '')
              + (f'. {len(med_ut) - len(kvar)} av {len(med_ut)} anrop har sitt resultat på plats'
                 + (f'; kvar att lägga: {sum(x["expectCredits"] for x in kvar)} krediter.' if kvar else ': inget är kvar att lägga.') if med_ut else
                 '. Vad som är lagt står i liggaren (.runtime/runway-api/ledger.json).'))


if (a.rundplan or a.rundankare or a.rundlage != 'vanlig') and not a.runda:
    sys.exit('--rundplan, --rundankare och --rundlage hör till --runda.')
if a.runda:
    if a.lage or PLATS_SAGD or a.fran_vilan or a.fart != 1 or a.bara_ankarbilder or a.om_klipp or a.efter_prov or a.steg != '1-6':
        sys.exit('--runda använder rundans kortantal, ankare och naturliga fart. Använd --rundplan för en utskrift eller --rundankare för beställningsfiler.')
    from rundfilm import las_plan, forbered, personankare
    bilder = personankare(a.rundankare or [])
    plan = las_plan(CASINO, NAMN, a.runda, a.rundlage, bilder)
    if a.rundplan:
        print(json.dumps(plan, ensure_ascii=False, indent=2))
    else:
        forbered(CASINO, UT, plan, a.kamera, a.upplosning, bilder, anropets_pris)
    sys.exit(0)

if a.till_biblioteket and not a.lage:
    spara_i_biblioteket()
    sys.exit(0)
if not a.lage:
    namnet_ledigt()   # (före allt som skriver: steg 1 skriver personens fil, som bygg_docka.py läser)
    if a.utseende and 1 not in KOR and PFIL.exists():   # (utseendet i ord sparas vilket steg som än körs; steg 1 sparar det själv)
        _p = json.loads(PFIL.read_text(encoding='utf-8'))
        _p['utseende'] = a.utseende
        PFIL.write_text(json.dumps(_p, ensure_ascii=False, indent=1), encoding='utf-8', newline='\n')
    for nr in sorted(KOR):
        print(f'\n=== steg {nr}: {STEG[nr]} ===', flush=True)
        if nr == 7 and not a.ankarklipp:
            sys.exit('steg 7 (efterarbetet) finns bara med --ankarklipp')
        {0: steg_bilder, 1: steg_matt, 2: steg_docka, 3: steg_system, 4: steg_rorelser, 5: steg_film_ankare if a.ankarklipp else steg_film,
         6: steg_anrop_ankare if a.ankarklipp else steg_anrop, 7: lambda: steg_efter(a.efter_prov)}[nr]()
lage()
