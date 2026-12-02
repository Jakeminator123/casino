---
name: avsluta-arbete
description: Använd i casino när ett arbete är färdigt och ska in i Git - tester, städning, dokument, commit, kontrollen före push och push - eller när en push har stannat (rött i kontrollen, "Try running Pull first" i Cursor). Gäller också en underagent som lämnar sitt arbete till huvudagenten.
---

# Avsluta ett arbete

## Huvudagenten

1. **Kontrollera:** kör de berörda testfilerna från repots rot (`node --test <mapp>/tester/<fil>`; `npm test` i
   roten kör alla), och typkontrollerna när kod är ändrad (`studion/sidor/node_modules/.bin/tsc --noEmit -p
   tsconfig.json`, och `npm --prefix studion/sidor run types` för studions sidor: den skriver Nexts typer först, så
   den går också före första bygget, och väntar på ett bygge i samma mapp). Ett rött test som
   skyddar något som ska bestå betyder att orsaken rättas; annars tas testet bort och nämns i svaret.
2. **Städa:** ta bort det ändringen gjorde överflödigt, egna mappar i slasken och det producerade som blev underkänt
   eller ersatt (`node lagret/radera.ts <sak>`).
3. **Dokumenten:** rätta det ändringen gjorde fel, där saken står: mappens README för en karta, ett kommando
   eller ett kontrakt, `STATUS.md` för läget. Ersätt, lägg inte till.
4. **Commit:** stagea egna filer med namn (aldrig `git add -A` när andra arbetar), med
   ett kort meddelande om vad och varför.
5. **Push:** `git push`. Kontrollen före push läser varje fil som de utgående commitarna ändrar, och prövar sedan den
   pushade commiten i en ren kopia: `standarden/MATT.md` mot koden och `npm test` i roten. En rättelse i en senare commit
   räcker därför inte för en fil den stoppar: gör om den commit som aldrig har pushats. `node .githooks/check.ts
   --alla` prövar hela trädet i förväg, utan tester. Dockans tunga test (`dockan/tester/persondocka.test.ts`, en hel
   persons samling) körs i kontrollen bara när pushen rör dockans bygge (`DOLL_BUILD` i `.githooks/check.ts`): då tar
   kontrollen flera minuter, annars omkring en. Kör det testet för hand efter en ändring i `dockan/kropp/` eller
   `dockan/verktyg/`. Pusha en i taget: en push som landar medan en annan står i kontrollen gör att den andra avvisas
   och får göras om.
6. Säger kontrollen att `standarden/MATT.md` inte stämmer: kör `node standarden/matt.ts` och committa den. "Try running Pull first"
   i Cursor betyder att kontrollen blev röd: läs varför i stället för att dra.

## En underagent eller en annan chatt

Arbeta i din egen arbetskopia och committa där om uppdraget säger det; pusha, slå ihop och byt gren gör
huvudagenten. Lämna över med en fillista: vad som ändrades, kontrollens resultat som tal, det som är osäkert, och
kostnaden om något var betalt.
