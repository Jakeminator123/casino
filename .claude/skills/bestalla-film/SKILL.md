---
name: bestalla-film
description: Använd i blackjack-dealer när en film eller stillbild ska beställas hos Runway - att lägga och hämta ett anrop, en order från utkast till godkännande, efterarbetet - eller när en beställning som föll ska förklaras. Gäller runway-api (place, collect, lagg, hamta), data/orders/, order-new, order-approve, order-put, order-collect och film-after. Inte granskningen (granska-film) eller en hel ny dealer ur bilder (ny-dealer).
---

# Beställa en film eller stillbild

Kommandon körs från `blackjack-dealer/`. Vilken modell, vilka fält, priser och vad proven har visat: skillen `runway`.
Texterna står i `src/order-prompts.ts`, taken och fullmakten i `data/order-policy.json`: ändra dem där.

## Ramarna

- **Betalt** är regel 1 i rotens `AGENTS.md`: förbered, säg kostnaden och vänta på hans ja i chatten, också för en
  godkänd order. Huvudagenten lägger anropen. Läs saldot först (`node tools/runway-api.ts org`, gratis).
- **En tagning per klipp,** och en ny bara av det som föll. Ett oprövat sätt prövas med ett anrop innan fler görs.
- **Det som återanvänds i ett betalt anrop** (en ankarbild, en styrbild) är först sett och godkänt.
- **Ett anrop som inte svarade är OSÄKERT och läggs aldrig om:** det kan ha gått och kostat. Läs läget med `task`.
- Signerade adresser från Runway skrivs aldrig i repot: lägg dem i en skriptfil i slasken.

## Ett anrop, den väg en persons film går i dag

`avatar-auto-pipeline/ny_dealer.py` skriver anropen färdiga (skillen `ny-dealer`); ett eget prov skrivs som
`{ name, what, endpoint, body, expectCredits }`, där `"$file:<sökväg>"` i `body` laddar upp en fil.

```text
node tools/runway-api.ts place <anrop.json> [--jakob "<hans ord och datum>"]
node tools/runway-api.ts task <namn>              läget, gratis
node tools/runway-api.ts collect <namn> <fil>     väntar och sparar det levererade
```

Anropet står i liggaren (`.runtime/runway-api/ledger.json`) innan det skickas, och taken i orderpolicyn håller det.
`--jakob` behövs över fullmakten. Sidan `/studio/bestall/` visar liggaren: varje anrop med pris och dag, det som
väntar på att hämtas, senast kända saldo och agenternas dag. Den läser bara; inget läggs därifrån.

## En order

`data/orders/<id>.json` visar exakt den text och de bilder som går till Runway. Orderna har ingen sida i studion.

1. **Utkast:** dockans film in med `node tools/doll-reference-put.ts <film.mp4> --id <id> --from READY-C --to P4.C1
   --doll grund --kamera kameran`, personens styrbild med `--id <id> --person <namn> --styrbild <bild> --utseende
   "<orden>"`, och sedan `node tools/order-new.ts --person <namn> GIV-2.3 P4.C1 --reference <id>` (`--dry` visar bara).
2. **Godkänn:** `node tools/order-approve.ts <id> --mandate "<uppdraget>"` inom fullmakten, annars `--jakob "<hans ord
   och datum>"`. Hashen fryses: en ändring är en ny order.
3. **Lägg och hämta:** `node tools/runway-api.ts lagg <id>` och `hamta <id>` (Kling 4 och WAN 3). Originalet
   `take-<n>/source.*` ändras aldrig.
4. **Efterarbeta:** `node tools/film-after.ts <id> <n>` skalar filmen till standardens bild. En film i nyckelfärger
   får dockans takt och läggs på vårt bord med `../filmen/efterarbete/i-dockans-takt.ts` och `../filmen/efterarbete/lagg-pa-bord.ts`
   (verktygens huvud säger hur).
5. **Granska** (skillen `granska-film`) och visa det som ett prov (skillen `visa-for-jakob`).

Recepten i `data/order-methods.json` och `order-new.ts <dealer> <steg>` hör till klippbanken, som inte har någon
dealer och är på väg bort.

## Fällorna

- **Texten:** bilderna säger vem och var, texten bara rörelsen. En handling per film, positivt formulerad, utan
  bildpunkter eller tider, och bara det som syns i klippet.
- **Färgerna** skiljer mellan modellerna (Kling 4 är BT.709-märkt, WAN 3 omärkt), så modellen i posten måste stämma.
- **En ny modell:** en post i `MODELS` (`src/order-model.ts`), ett pris i orderpolicyn, ett efterarbete i `TREATMENTS`
  (`src/film-after.ts`) och ett första anrop som prov.
