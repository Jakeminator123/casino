---
name: avsluta-arbete
description: Använd i blackjack-dealer när ett arbete är färdigt och ska in i Git - tester, städning, dokumentation, staging, commit, kontrollen före push, push och kontroll av fjärren - eller när en push har stannat (rött i kontrollen, "Try running Pull first" i Cursor). Gäller också en underagent eller en annan chatt som arbetar bredvid andra och lämnar sitt arbete till huvudagenten.
---

# Avsluta ett arbete

Kommandon körs från `blackjack-dealer/`. Reglerna för Git, kontrollen, testerna, städningen och flera chattar står i
rotens `AGENTS.md`; här är ordningen.

## En underagent eller en annan chatt

- Säg till huvudagenten vilka filer du tar innan du ändrar dem; en skribent per fil. Rör inte andras filer, grenar eller
  träd.
- Kör inga Git-kommandon som ändrar tillståndet (commit, stash, checkout, reset, push) om uppdraget inte säger det.
- Lämna över med en fillista: vad som ändrades, kontrollens resultat och det som är osäkert. Ett prov som väntar på
  Jakobs dom blir ett kort i Beslut genom huvudagenten; betalt arbete rapporteras med belopp.

## Huvudagenten

1. Vänta in eller stoppa egna underagenter. Bevara Jakobs plan, domar och orderutkast.
2. **Kontrollera:** kör de berörda testfilerna (`node --test <fil>`). Rött stoppar: skyddar testet något som ska bestå
   rättas orsaken och skyddet sänks aldrig; annars är det ett gammalt test som tas bort i samma ändring och nämns i
   svaret.
3. **Städa:** ta bort det ändringen gjorde överflödigt och egna mappar i slasken. Efter mediearbete: `npm run gallra`
   och `node ../lager.ts`.
4. **Dokumentera, nerifrån och upp:** kommentaren i koden, `README.md` om en mapp eller ett kommando ändrats,
   `docs/SYSTEM.md` om ett kontrakt ändrats, `AGENTS.md` om hans ord ändrat en regel, och `STATUS.md`, där det
   inaktuella ersätts.
5. **Commit:** stagea egna filer med namn (aldrig `git add -A` när andra arbetar), ett kort meddelande om vad och
   varför.
6. **Push:** `npm run check` och sedan `git push`. Kontrollen läser varje fil de utgående commitarna lägger till eller
   ändrar som Git har den, och stoppar en `.env`-fil, media, en fil över 5 MB, det som liknar en nyckel eller en
   sökväg till en viss dator, och en tung textfil som rotens `.ignore` inte döljer. En rättelse i en senare commit
   räcker därför inte: en commit som aldrig har pushats görs om lokalt. Sedan prövas den pushade commiten i en ren
   kopia i en tillfällig mapp, så det som inte är committat, ditt eller andras, varken hjälper eller stjälper: `MATT.md`
   och `VAGAR.md` mot koden (kontrollen skriver inte om dem, den säger vilket kommando som gör det), och `npm test` i
   `blackjack-dealer` när något i de fyra projektmapparna eller rotens kod har ändrats eller tagits bort.
   `node ../.githooks/check.ts --alla` prövar hela trädet som det ligger, nya filer också, före en commit (utan
   tester). Läs fjärrens SHA efteråt (`git rev-parse origin/main`).
7. Ingen force-push, ingen `--no-verify`. "Try running Pull first" i Cursor betyder att kontrollen före push blev röd:
   läs varför i stället för att dra.

En push är skild från deploy, mediauppladdning och betald generering, som kräver Jakobs ord.
