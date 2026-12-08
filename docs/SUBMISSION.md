# Netlify Unwrapped submission: Retrospective

Submit at https://www.netlify.com/unwrapped/submit/ (sign in with the same Netlify account that owns the site).
Week 2 (Track 2) is open **Dec 8, 00:00 PT to Dec 14, 23:59 PT** (Dec 8 08:00 UTC to Dec 15 07:59 UTC).
This is the second week-2 entry from this team (one per theme). Stand-In is the work tools entry; Retrospective is the year in review entry.
After the deadline: no production deploys to this site until winners are announced (Dec 18).

| Field | Value |
| --- | --- |
| Name | (your name, as on the Netlify account) |
| Email | (your Netlify account email) |
| App name | Retrospective |
| One-line description | Your year, hung like a museum show: write a few moments from 2026 and an AI curator titles the exhibition, groups your year into rooms, writes a placard and commissions an abstract artwork for every moment, and friends sign the guestbook. |
| Live Netlify site URL | https://retrospective-2026.netlify.app |
| Netlify team | rimurut12x-droid |
| Track / week | Week 2 |
| Theme | Year in review |
| Netlify primitive | Netlify Database and Netlify AI Gateway (pick both if the form allows; otherwise Netlify AI Gateway) |
| How the app uses it | See the line below |
| Teammates | none (solo) |
| Code link (optional) | https://github.com/rimurut12x-droid/retrospective |
| Test credentials | Not needed. No login. Demo show: https://retrospective-2026.netlify.app/x/sam-rivera-2026-8c9653 · Lobby with the Collective Wing: https://retrospective-2026.netlify.app |
| Primitive screenshot | docs/retrospective-gallery.png |
| Demo video (if asked) | https://youtu.be/g6BCJXtaR68 |
| X handle (if asked) | @0xmaxzz |

## "How your app uses the primitive" (paste)

Netlify AI Gateway is the museum's curator, with no API keys in code. It reads the moments someone sends and hangs a full one-person retrospective as structured JSON: exhibition title, wall text, curator's note, themed rooms, a placard and "medium" line for every moment, the palette, motif and mood that drive each generated artwork, and the centerpiece. A second call reads every public show together and writes the Collective Wing, a room about what the year was like for everyone. Netlify Database holds the museum: exhibitions, rooms, works, guestbook notes, the cached Collective Wing and rate limits, all in Postgres with schema shipped as migrations.

## Short version (if the field is one line)

AI Gateway curates each year into a museum show (rooms, placards, art direction) and writes a Collective Wing across all public shows; Netlify Database stores exhibitions, works, guestbooks and the wing.

## Social post (optional, #NetlifyUnwrapped)

Year-in-review apps give you a stats slide. Retrospective gives you a museum show: write a few moments from 2026, and an AI curator hangs them in rooms with placards and an artwork for each one. Friends sign the guestbook. Built on Netlify AI Gateway + Netlify Database. https://retrospective-2026.netlify.app #NetlifyUnwrapped
