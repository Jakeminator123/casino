---
name: visa-for-jakob
description: Använd i casino när något ska visas för Jakob eller ett svar skrivas till honom - en sida i studion (127.0.0.1:4319), ett prov, en film han ska döma, en fråga som väntar på hans svar. Gäller länkar till studion, provmappar i domen/prov/, kort i Beslut, hans anteckningar och hur svaret skrivs.
---

# Visa Jakob något

Kommandon körs från repots rot.

- **Studion** på `http://127.0.0.1:4319/studio/` är där han ser saker, inte lösa filer. `node studion/server/server.ts
  --ensure` före en länk, och `node studion/server/server.ts --open "<sida>"` visar sidan i hans flik. Öppna aldrig adressen
  med `start`; en agents egen sida öppnas med `?robot=1`.
- **Ett prov** är mappen `domen/prov/<namn>/` med `proof.json` (`title`, `description`, `area`, en etikett per fil
  i `labels`), visad i Granska (`/studio/granska/?prov=<namn>`). `area` är ett av `rorelser`,
  `ansikte-och-hander`, `filmer`, `bord-och-kamera`, `avatarer`, `studion`. Originalen (de betalda filmerna och
  modellerna) ligger i provets `original/`. Hans egen dom är aldrig förifylld.
- **Visa i bild eller film,** i filmens storlek, med en stillbild bredvid varje film (filmer kan se utfrätta ut i hans
  flik). En film eller figur får en oberoende blick först (skillen `doma`).
- **Det som väntar på honom** står under "Väntar på Jakob" i `STATUS.md`; ett prov som väntar på hans dom får också
  ett kort i Beslut (`domen/beslut.json`), som tas ut när svaret är utfört. Kort läggs med `node domen/verktyg/beslut.ts
  lagg <kort.json>` och tas ut med `node domen/verktyg/beslut.ts ut <id>`, aldrig för hand: verktyget skriver under
  samma lås som sidan, så hans svar tappas inte. Teknik frågas inte: bestäm, och säg det.
- **Hans ord:** läs anteckningarna i Granska före ett svar (`node domen/verktyg/proof-notes.ts`; `--answer <nr> "<text>"` svarar,
  `--read <nr>` markerar läst) och fältet `answer` på korten i Beslut. Bara sidan skriver hans ord. Det som består i en
  anteckning får sin rad i `domen/DOMAR.md` innan provet raderas; raderna om ett raderat prov tas då bort.
- **Svaret:** svenska, slutsatsen först, vanliga ord och kort. Säg vad som är kontrollerat och vad som är skattat, vad
  en granskare sa (märkt som inte hans ord), och vilka beslut som togs i hans ställe.
- Ett fel på hans telefon läses med hans skärmbild; en headless-inspelning visar inte vad en telefon gör.
