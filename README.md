# Retrospective

**Your year, hung like a museum show.**

Live: **https://retrospective-2026.netlify.app** · Walk through a demo show: [Small Hours, Long Light](https://retrospective-2026.netlify.app/x/sam-rivera-2026-8c9653)

**Demo video:** https://youtu.be/g6BCJXtaR68

Built for **Netlify Unwrapped 2026, week 2 (year in review)** on **Netlify Database** and **Netlify AI Gateway**.

## The idea

Year-in-review apps turn your year into a stats slide: minutes listened, steps walked, top genre. The things that actually made a year (quitting a job mid-sentence, eleven failed loaves of bread, a night in a hospital chair) don't fit on a chart.

Retrospective treats your year the way a museum treats an artist: as a body of work worth a proper show.

## How it works

1. **Hang your year.** Write four to twelve moments, one line each, with the month. Big or tiny, both work.
2. **The curator hangs the show.** AI Gateway reads every moment and curates a one-person retrospective:
   - an exhibition title and the entrance wall text
   - a dry, affectionate curator's note
   - your year grouped into 2 to 4 themed rooms (by meaning, not by month)
   - a museum placard for every work, with a title and a "medium" made of the moment's real materials ("Airport floor, borrowed charger, 4 a.m. light")
   - one centerpiece: the moment the year was secretly about
3. **Every moment becomes an artwork.** The curator picks a palette, a motif and a mood for each work. The app paints a deterministic abstract piece from those choices, so the same work always looks the same.
4. **Friends visit and sign the guestbook.** Share the visitor link. Visitors walk the rooms and leave notes on the whole show or on a single work.
5. **The Collective Wing.** Artists can choose to show their exhibition in the public lobby. Once three or more are on display, the curator reads all of them together and hangs one room about what the year was like for everyone. It rewrites itself as new shows open.

## How it uses the Netlify primitives

**Netlify Database (Postgres)** holds the museum:

| Table | Role |
| --- | --- |
| `exhibitions` | title, wall text, curator note, centerpiece, lobby opt-in, visit count, hashed owner key |
| `rooms` | themed rooms in hanging order, with intros |
| `works` | one row per moment: the artist's words, placard, medium, palette, motif, mood, room and position |
| `guestbook` | visitor notes, on the whole show or on one work |
| `collective` | cached Collective Wing curation, keyed by how many public shows it read |
| `rate_hits` | fixed-window rate limits for the public AI endpoints and a daily AI budget |

Schema and fixes ship as migrations in [`netlify/database/migrations`](netlify/database/migrations), applied by Netlify on deploy. Queries use the `@netlify/database` `sql` tagged template (parameterized). The lobby is a single query that aggregates each show's works with `json_agg`.

**Netlify AI Gateway** does the curation, with zero keys in the code (the gateway injects `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL` for the official Anthropic SDK). Both calls use `claude-haiku-5-5` with JSON-schema structured output, so palette and motif come back as valid enum values:

| Step | Input | Output |
| --- | --- | --- |
| Curate | artist, year, moments | title, wall text, curator note, rooms, placards, palette, motif, mood, centerpiece |
| Collective Wing | every public show's titles, rooms and works | title, wall text, 3 to 5 recurring threads |

The server checks the model's room plan so every moment hangs exactly once, even if the model drops or repeats one. All AI calls live in [`netlify/lib/ai.ts`](netlify/lib/ai.ts). The API is one function, [`netlify/functions/api.mts`](netlify/functions/api.mts). The generative art is [`src/components/Art.tsx`](src/components/Art.tsx).

## Privacy and safety

- No accounts. Opening an exhibition returns a private owner link with a random key. Only its SHA-256 hash is stored. The key travels in the URL fragment, so it never reaches server logs, and the page removes it from the address bar once it is saved in the browser.
- Exhibitions are unlisted by default. Only shows whose owners opt in appear in the lobby or are read by the Collective Wing, which is told not to name or quote anyone.
- Owners can hide a show from the lobby, remove guestbook notes, or take the whole exhibition down (works, placards and notes are deleted).
- The curator is told to use only what the moments say and never invent people, places or events.
- Per-IP hourly limits on curation and guestbook signing, plus a global daily AI cap, all stored in Netlify Database.

## Run it locally

```bash
npm install
npx netlify login
npx netlify link
npx netlify database migrations apply
npm run dev
```

`npm run dev` runs Vite with `@netlify/vite-plugin`, which emulates Functions and a local Postgres for Netlify Database. AI Gateway calls need a linked site with at least one production deploy.

Stack: Vite + React + TypeScript, Netlify Functions, `@netlify/database`, `@anthropic-ai/sdk`.

## License

MIT
