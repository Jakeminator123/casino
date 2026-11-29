---
name: publicera-kopian
description: Använd i blackjack-dealer när studions låsta kopia på nätet (dealer-lake.vercel.app, Vercel-projektet dealer-studio) ska publiceras igen, ändras, tas bort eller kontrolleras, eller när lösenord eller öppenhet ska ändras. Bara på Jakobs uttryckliga ord. Gäller publish-studio, data/studio-release.json, Vercel och Blob.
---

# Kopian på nätet

**Nätdelen vilar** (Jakob 2026-11-25), och kopians kod (`blackjack-dealer/cloud/` och publiceringsverktygen) är på väg
bort ur repot. Kopian hos Vercel står kvar som den är tills han säger till. Inget publiceras, laddas upp eller
raderas utan hans uttryckliga ord, och ett ja gäller den gången (regel 1 i rotens `AGENTS.md`). Kommandon körs från
`blackjack-dealer/`.

## Vad som ligger där

- `https://dealer-lake.vercel.app`: studion som låst kopia från 2026-11-20 (commit `c9d006d`; `/meta.json` säger
  vilken). Allt går att läsa, inget att ändra. Den visar studion som den var då.
- **Vercel:** teamet `jakeminator123s-projects`, projektet `dealer-studio`, utan Git-koppling: varje version läggs upp
  färdigbyggd. Varje CLI-kommando får `--scope jakeminator123s-projects`, och länken ligger bara i
  `.runtime/studio-deploy/`.
- **Blob:** `dealer-studio-media`. Storens id och kvittot med varje films adress (`.runtime/studio-blob/`) går aldrig
  in i Git: adresserna öppnar filmerna utan lösenord.
- **Låset:** `DEALER_OPPEN=allt` i Vercel gör kopian öppen för läsning; boten och önskemålslådan kräver alltid
  lösenordet `DEALER_LOSEN`, som bara står i Vercel. Byte: `vercel env rm` och `vercel env add` med `--cwd
  .runtime/studio-deploy`, sedan en ny deploy.

## Om han ber om en ny publicering

Verktyget är skrivet för ett repo med spel och klippbank och har inte körts sedan dess: pröva det först med
`node tools/publish-studio.ts --kor --bara-bygge`, och rätta det efter dagens repo innan något skickas.

1. Koden pushad till `origin/main`; körningen görs från Jakobs utcheckning.
2. Planen: `node tools/publish-studio.ts --worktree <rent träd>` visar commit och steg; inget körs.
3. Körningen: samma kommando med `--kor` (lösenordet för kontrollen i `DEALER_LOSEN_PROV`). Servern på 4319 rörs inte.
4. Faller kontrollen efter deployen: `vercel rollback --scope jakeminator123s-projects --cwd .runtime/studio-deploy`.
5. Se på kopian som en ny besökare efteråt, också i telefonstorlek.

Att ta bort kopian eller dess Blob: bara på hans ord.
