# filmen

Från en inspelning av dockan till en film av en person. I dag ligger efterarbetet här:

```
filmen/
  efterarbete/
    lagg-pa-bord.ts    lägger en filmad dealer på vårt eget bord: klipper ut ur den gröna filmen, `--egen-sko` lägger
                       vår sko, `--docka` byter spårkortet mot vårt eget kort efter dockans tal
    i-dockans-takt.ts  ger en film som en filmmodell gjort ur dockans stillbilder dockans takt (`--takt`)
    plattor/           bordet ensamt och bordet med skon genom livebordets kamera (platta-bord-ensamt.png,
                       platta-bord-med-sko.png): indata som varje film läggs på. Går inte in i Git; receptet för att
                       göra om dem står överst i lagg-pa-bord.ts
```

Kommandona körs från repots rot (`node filmen/efterarbete/lagg-pa-bord.ts …`); `avatar-auto-pipeline/ny_dealer.py`
steg 7 kör dem.

Hit flyttar senare resten av filmens väg, som ännu ligger i `../blackjack-dealer/` och `../avatar-auto-pipeline/`:
anropen till Runway och liggaren över dem, fullmakten, `ny_dealer.py` steg 5–7 och filmregistret.
