---
name: visa-for-jakob
description: Använd i casino när något ska visas för Jakob eller ett svar skrivas till honom - en sida i studion (127.0.0.1:4319), ett prov, en film han ska döma, en fråga som väntar på hans svar. Gäller länkar till studion, provmappar i domen/prov/, kort i Beslut, hans anteckningar och hur svaret skrivs.
---

# Visa Jakob något

Kommandon körs från repots rot.

- **Studion** på `http://127.0.0.1:4319/studio/` är där han ser saker, inte lösa filer. `node studion/server/server.ts
  --ensure` före en länk, och `node studion/server/server.ts --open "<sida>"` visar sidan i hans flik. Öppna aldrig adressen
  med `start`; en agents egen sida öppnas med `?robot=1`.
- **Ett prov bara för hans öga** (AGENTS.md, Jakob 2026-12-02): en film eller bild av en docka, en person eller en
  rörelse. En ändring i kod, i studions sidor, i ett verktyg eller i ett dokument blir inget prov och ingen PR som väntar
  på honom: den går till `main` efter den egna kontrollen, och svaret säger vad han ser ändrat och var.
- **Visa resultatet.** Lägg filmen eller bilden som Jakob ska se direkt i `domen/prov/<namn>/`. Studion hittar den
  automatiskt. Lägg till `proof.json` för en tydligare titel, ett område eller etiketter om de behövs. Behåll de betalda
  originalen i `original/`. En film får en förhandsbild från spelaren när det saknas en stillbild.
- **Öppna det han ska se.** Länka till `/studio/granska/?prov=<namn>`. Om det finns flera filer, länka direkt till
  den aktuella med `&fil=<filnamn>`. Spela själv upp filmen. Titta i närbild där något behöver undersökas.
- **Ett svar räcker.** Visa filmen eller bilden i chatten och länka till Granska. Jakob svarar normalt i chatten.
  Spara hans egna ord med `node domen/verktyg/proof-notes.ts --chatt <prov> <fil eller -> "Hans exakta ord"`.
  Ange `--val bra` eller `--val inte-bra` när han själv har gjort det valet. Granska tar också emot kommentarer. Ett separat val,
  som vilken av två miljöer som ska byggas, hör hemma i Beslut. För ett sådant kort finns `node domen/verktyg/beslut.ts`.
  STATUS sammanfattar arbetets läge. Proven som väntar på ett omdöme syns redan i Granska.
- **Följ upp hans ord** i det berörda provet (`node domen/verktyg/proof-notes.ts`) eller i Beslut för ett separat val.
  Ta vara på bestående önskemål i `domen/DOMAR.md`. Svara kort med vad du har sett, rättat eller behöver hans val om.
- Ett fel på hans telefon läses med hans skärmbild; en headless-inspelning visar inte vad en telefon gör.
