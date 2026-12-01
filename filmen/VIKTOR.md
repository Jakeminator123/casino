# Viktors personfilmer

Status verifierad 1 december 2026 mot Runways lokala liggare, leveransernas SHA-256 och MP4-filerna i Granska. `viktor` är persondockan och `viktor-berg` är personen. En inspelning av den vita dockan kan öppnas igen i Dockan. En personfilm är den hämtade filmen av den framställde Viktor.

| Rörelse och ankare | Personfilm som finns | Kamera | Vad som återstår |
| --- | --- | --- | --- |
| Väntan och korta slingor i A1 | Film 5 (5,04 s) och film 10 (9,04 s). Film 11 (16,83 s) återanvänder viloslingorna i ny ordning. | Livekameran för 5, plats 1 för 10–11 | Övriga kameror och viloställningarna A1S/A1V |
| Ur A1 till skon, genom handbytet till P4.C1 och P6.C1, hem via skon | Film 4 (9,04 s). Jakob pekade på armen i sista 0,4 s av referensinspelningen och gav personfilmen Inte bra. | Livekameran (plats 4) | Övriga platser, kort 2–7, skarv direkt till nästa handbyte och direkt hem till A1 |
| P4.C1 från enbart ankarbilder | Runway hämtade leveransen. Granska registrerade Inte bra. Ingen lokal kopia i prov eller personkörning motsvarar kvittots SHA-256. | Livekameran | En spelbar och bedömd ersättning |
| Dealerns öppna och dolda kort, vändning i A1 | Ny referensinspelning med Viktor, 10,53 s från A1 och tillbaka i A1. En förberedd beställning för dessa två egna kort och vändningen. | Plats 1 | Personfilmen. Övriga egna kort och kameror |
| Insatsvila, svep, redo vid skon, spelarbeslut, rätta kort, marker ut/in, insamling och byte av vila | Saknar belagd Viktor-personfilm. | Alla sju | Film av respektive förlopp och bedömning |

Äldre prov är `domen/prov/viktor-fran-vilan-20261130/`. Fyra videoordrar har status HÄMTAD och debiterades 136, 76, 39 respektive 136 krediter. Tre leveransoriginal finns med exakt SHA-256. Där finns även anropsfilen `original/plats1/anrop/film.json` för en sidovy av två givar. Order med det namnet saknas i liggaren. Bilder av Viktor och de sju kamerainspelningarna av hans persondocka räknas för sig.

## Nästa personfilm

`domen/prov/viktor-egna-kort-20261201/` innehåller den spelbara Viktor-tagningen, originalinställningarna, tiderna, två personankare från samma kamera och anropsfilen. Första och sista bilden visar samma Viktor i vila. Sista bilden har de två öppna korten från tagningens slut. Kling 4 i 720p får 11 sekunder referens och gör 11 sekunder film. Taket är 207 krediter. I referensen hålls den sista bildrutan 14 extra rutor i normal fart.

```text
node filmen/runway-api.ts preview domen/prov/viktor-egna-kort-20261201/original/anrop.json
```

Större rundor förbereds med `ny_dealer.py --runda`. Varje delbeställning anger sitt kortläge och båda personankarna från samma kamera. Se [personens filmväg](../personen/README.md).
