---
name: doma
description: Använd i casino när en film, en figur, en rörelse eller en bild ska visas för Jakob som något att döma och en oberoende blick ska tas först, eller när någon dömer i hans ställe. Gäller underlaget (domen/domare/underlag.ts), vad han fäller på och var domen förs in. Inte rutgranskningen av en beställd film (granska-film).
---

# En oberoende blick före Jakobs dom

En granskare som inte har gjort resultatet ser på det med ögat, strängt, och får resultatet och
`domen/DOMAR.md` men inte tillverkarens rapport. En räcker. Det den säger är märkt som inte hans ord, och hans
dom ersätter det. Kommandon körs från repots rot.

- **Underlaget:** `node domen/domare/underlag.ts <provmapp | film.mp4 | bild.png>` skriver blad, närbilder av ansikte
  och händer och `titta-har.txt` till `slask/domen/domare/<prov>/`. Måtten säger var det är värt att
  titta, de avgör inte. Döm aldrig på bladen ensamma: se närbilderna och provets bilder i full storlek.
- **Mot förlagan:** gör dockan det källan gör i samma ögonblick? Källan ses bara på den här datorn (`--ut` inne i
  `live-bj/rutor/`), och rutor ur filmen hamnar aldrig i ett prov eller hos en tjänst. Filens verkliga plats avgör: en
  länk, junction eller hård länk till filmen räknas som filmen, och en fil utanför repot också.
- **En andra röst** hos OpenAI (`node domen/domare/extern-domare.ts <provmapp> [--bilder a.png] [--torr]`) är ett val för en
  film av en person. Den är betald (regel 1 i rotens `AGENTS.md`) och skriver sitt svar i provets `proof.json` själv.

## Vad Jakob fäller på

- **Personen:** samma ansikte i första, mittersta och sista rutan; ett ansikte som blir dockans, yngre eller äldre
  fäller filmen.
- **Skak och stelhet:** småryck, värst i huvudet, och rörelser som inte känns naturliga.
- **Blicken:** in i kameran i vilan, inte uppåt; mot skon vid skon.
- **Händerna:** en trasig hand fäller allt. Fel är också en hand som svävar som en klo, en spänd eller stel hand,
  händer i varandra, fingrar genom kortet eller filten, och en krage eller ett lager ovanpå handleden.
- **Kroppen:** ingen arm genom bordets kant eller bålen; avslappnad i vilan.
- **Kortet:** ett slätt kort i samma storlek hela filmen, i en hand hela vägen, vänt av handen och aldrig av tom luft.
  Det flyttas inte av sig självt, och inga fler kort finns än dockan har. Skons kort ligger.
- **Inte fel:** det som ska vara en neutral standard. En skyltdocka eller en grå filt döms på mått, proportioner och
  rörelse. Hans Bra betyder bra nog att bygga vidare på.

## Föra in domen

Bra, Nja eller Inte bra, med de tyngsta skälen (fil och ruta eller sekund) och det granskaren skulle rätta. I provets
`proof.json`: `verdicts` per fil (`ok`, `remarks` eller `failed`) och fältet `domare` (`av`, `dag`, `dom`, `sakerhet`,
`skal`, `ratta`, `obs`; formen står i `studion/sidor/lib/api.ts`). Inget annat i filen ändras. Ett Inte bra går tillbaka
till den som gjorde resultatet. Ta bort underlaget i slasken efteråt.
