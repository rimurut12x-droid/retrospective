import type { Config, Context } from "@netlify/functions";
import { db, sha256, newKey, slugFor, allow } from "../lib/db.ts";
import { curate, collectiveWing, PALETTES, MOTIFS, type Moment } from "../lib/ai.ts";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fail = (message: string, status = 400) => json({ error: message }, status);
const clip = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

const DAILY_AI_CAP = 800;
const YEAR = 2026;

async function aiBudget(ip: string, kind: string, perHour: number) {
  if (!(await allow(`ip:${sha256(ip).slice(0, 16)}:${kind}`, perHour, 3600))) return "The museum needs a breather: hourly limit reached. Try again later.";
  if (!(await allow("global:ai", DAILY_AI_CAP, 86400))) return "The curators have gone home for today (daily AI budget reached). Try again tomorrow (UTC).";
  return null;
}

type Ex = { id: number; slug: string; owner_hash: string; is_demo: boolean };
async function find(slug: string) {
  const rows = await db().sql<Ex>`SELECT id, slug, owner_hash, is_demo FROM exhibitions WHERE slug = ${slug}`;
  return rows[0] ?? null;
}
const owns = (e: Ex, req: Request) => {
  const key = req.headers.get("x-owner-key") ?? "";
  return key.length > 0 && sha256(key) === e.owner_hash;
};

async function create(req: Request, ip: string) {
  const body = await req.json().catch(() => ({}));
  const artist = clip(body.artist, 40);
  const inLobby = body.inLobby === true;
  const raw: unknown[] = Array.isArray(body.moments) ? body.moments : [];
  const moments: Moment[] = raw
    .map((m) => ({ month: Number((m as Moment)?.month), text: clip((m as Moment)?.text, 220) }))
    .filter((m) => Number.isInteger(m.month) && m.month >= 1 && m.month <= 12 && m.text.length >= 3)
    .slice(0, 12);
  if (!artist) return fail("Add the artist's name (yours).");
  if (moments.length < 4) return fail("Hang at least 4 moments. A retrospective needs a few walls.");
  moments.sort((a, b) => a.month - b.month);
  const blocked = await aiBudget(ip, "create", 5);
  if (blocked) return fail(blocked, 429);

  const c = await curate({ artist, year: YEAR, moments });

  // Normalise the model's output so every moment hangs exactly once.
  const n = moments.length;
  const byIndex = new Map(c.works.filter((w) => w.index >= 0 && w.index < n).map((w) => [w.index, w]));
  const seen = new Set<number>();
  const rooms = c.rooms
    .slice(0, 4)
    .map((r) => ({ ...r, works: r.works.filter((i) => i >= 0 && i < n && !seen.has(i) && (seen.add(i), true)) }))
    .filter((r) => r.works.length > 0);
  const leftovers = [...Array(n).keys()].filter((i) => !seen.has(i));
  if (leftovers.length) {
    if (rooms.length) rooms[rooms.length - 1].works.push(...leftovers);
    else rooms.push({ name: "The Year", intro: "Everything, in order.", works: leftovers });
  }
  const centerpiece = Number.isInteger(c.centerpiece) && c.centerpiece >= 0 && c.centerpiece < n ? c.centerpiece : 0;

  const key = newKey();
  const slug = slugFor(`${artist}-${YEAR}`);
  const [ex] = await db().sql<{ id: number }>`
    INSERT INTO exhibitions (slug, owner_hash, artist, year, title, wall_text, curator_note, centerpiece, in_lobby)
    VALUES (${slug}, ${sha256(key)}, ${artist}, ${YEAR}, ${clip(c.title, 80) || `${artist}, ${YEAR}`}, ${clip(c.wall_text, 1200)},
            ${clip(c.curator_note, 300)}, ${centerpiece}, ${inLobby})
    RETURNING id`;
  let pos = 0;
  for (const [ri, r] of rooms.entries()) {
    const [room] = await db().sql<{ id: number }>`
      INSERT INTO rooms (exhibition_id, position, name, intro) VALUES (${ex.id}, ${ri}, ${clip(r.name, 60)}, ${clip(r.intro, 400)}) RETURNING id`;
    for (const i of r.works) {
      const w = byIndex.get(i);
      const m = moments[i];
      const palette = PALETTES.includes(w?.palette as never) ? w!.palette : PALETTES[i % PALETTES.length];
      const motif = MOTIFS.includes(w?.motif as never) ? w!.motif : MOTIFS[i % MOTIFS.length];
      await db().sql`
        INSERT INTO works (exhibition_id, room_id, position, month, moment, title, medium, placard, palette, motif, mood)
        VALUES (${ex.id}, ${room.id}, ${pos++}, ${m.month}, ${m.text}, ${clip(w?.title, 80) || "Untitled"}, ${clip(w?.medium, 160)},
                ${clip(w?.placard, 700)}, ${palette}, ${motif}, ${Math.max(0, Math.min(100, Math.round(w?.mood ?? 50)))})`;
    }
  }
  // Keep the centerpiece pointing at a work id rather than a prompt index.
  await db().sql`
    UPDATE exhibitions SET centerpiece = COALESCE((SELECT id FROM works WHERE exhibition_id = ${ex.id} AND moment = ${moments[centerpiece].text} LIMIT 1), 0)
    WHERE id = ${ex.id}`;
  return json({ slug, ownerKey: key }, 201);
}

async function show(slug: string) {
  const rows = await db().sql`
    UPDATE exhibitions SET visits = visits + 1 WHERE slug = ${slug}
    RETURNING id, slug, artist, year, title, wall_text, curator_note, centerpiece, in_lobby, is_demo, visits, created_at`;
  const ex = rows[0] as { id: number } | undefined;
  if (!ex) return fail("No exhibition hangs here.", 404);
  const [rooms, works, guestbook, [counts]] = await Promise.all([
    db().sql`SELECT id, position, name, intro FROM rooms WHERE exhibition_id = ${ex.id} ORDER BY position`,
    db().sql`SELECT id, room_id, position, month, moment, title, medium, placard, palette, motif, mood FROM works WHERE exhibition_id = ${ex.id} ORDER BY position`,
    db().sql`SELECT id, work_id, visitor, note, created_at FROM guestbook WHERE exhibition_id = ${ex.id} ORDER BY created_at DESC LIMIT 60`,
    db().sql<{ notes: number }>`SELECT COUNT(*)::int AS notes FROM guestbook WHERE exhibition_id = ${ex.id}`,
  ]);
  return json({ exhibition: ex, rooms, works, guestbook, notes: counts.notes });
}

async function sign(e: Ex, req: Request, ip: string) {
  const body = await req.json().catch(() => ({}));
  const note = clip(body.note, 280);
  const visitor = clip(body.visitor, 40);
  const workId = body.workId == null ? null : Number(body.workId);
  if (note.length < 2) return fail("Write something in the guestbook first.");
  if (!(await allow(`ip:${sha256(ip).slice(0, 16)}:sign`, 12, 3600))) return fail("You've signed a lot of guestbooks this hour. Try again later.", 429);
  if (workId !== null) {
    const ok = await db().sql`SELECT 1 FROM works WHERE id = ${workId} AND exhibition_id = ${e.id}`;
    if (!ok.length) return fail("That work isn't in this exhibition.", 404);
  }
  const [row] = await db().sql`
    INSERT INTO guestbook (exhibition_id, work_id, visitor, note) VALUES (${e.id}, ${workId}, ${visitor}, ${note})
    RETURNING id, work_id, visitor, note, created_at`;
  return json(row, 201);
}

async function lobby() {
  const [shows, [stats]] = await Promise.all([
    db().sql`
      SELECT e.slug, e.artist, e.year, e.title, e.visits, e.is_demo,
             (SELECT json_agg(json_build_object('palette', w.palette, 'motif', w.motif, 'mood', w.mood, 'id', w.id) ORDER BY w.position)
                FROM works w WHERE w.exhibition_id = e.id) AS works,
             (SELECT COUNT(*)::int FROM guestbook g WHERE g.exhibition_id = e.id) AS notes
      FROM exhibitions e WHERE e.in_lobby ORDER BY e.is_demo DESC, e.created_at DESC LIMIT 12`,
    db().sql`
      SELECT (SELECT COUNT(*)::int FROM exhibitions) AS exhibitions,
             (SELECT COUNT(*)::int FROM works) AS works,
             (SELECT COALESCE(SUM(visits), 0)::int FROM exhibitions) AS visits,
             (SELECT COUNT(*)::int FROM guestbook) AS notes`,
  ]);
  return json({ shows, stats });
}

async function collective(ip: string) {
  const shows = await db().sql<{ id: number; title: string }>`SELECT id, title FROM exhibitions WHERE in_lobby AND year = ${YEAR} ORDER BY created_at DESC LIMIT 40`;
  if (shows.length < 3) return json({ ready: false, needed: 3 - shows.length });
  const [cached] = await db().sql<{ body: unknown; show_count: number; created_at: string }>`
    SELECT body, show_count, created_at FROM collective WHERE year = ${YEAR} ORDER BY created_at DESC LIMIT 1`;
  const fresh = cached && (cached.show_count === shows.length || Date.now() - new Date(cached.created_at).getTime() < 6 * 3600e3);
  if (fresh) return json({ ready: true, ...cached });
  // Only regenerate a few times a day, whoever triggers it.
  if (!(await allow("global:collective", 12, 86400)) || (await aiBudget(ip, "collective", 4))) {
    return cached ? json({ ready: true, ...cached }) : json({ ready: false, needed: 0 });
  }
  const ids = shows.map((s) => s.id);
  const details = await db().sql<{ title: string; artist: string; rooms: string[]; works: string[] }>`
    SELECT e.title, e.artist,
           ARRAY(SELECT r.name FROM rooms r WHERE r.exhibition_id = e.id ORDER BY r.position) AS rooms,
           ARRAY(SELECT w.title || ' (' || w.moment || ')' FROM works w WHERE w.exhibition_id = e.id ORDER BY w.position) AS works
    FROM exhibitions e WHERE e.id = ANY(${ids})`;
  const body = await collectiveWing(YEAR, details);
  await db().sql`INSERT INTO collective (year, body, show_count) VALUES (${YEAR}, ${JSON.stringify(body)}::jsonb, ${shows.length})`;
  return json({ ready: true, body, show_count: shows.length, created_at: new Date().toISOString() });
}

export default async (req: Request, context: Context) => {
  const parts = new URL(req.url).pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  const ip = context.ip || "unknown";
  try {
    if (parts[0] === "lobby" && req.method === "GET") return await lobby();
    if (parts[0] === "collective" && req.method === "GET") return await collective(ip);
    if (parts[0] !== "exhibitions") return fail("Not found", 404);
    if (parts.length === 1 && req.method === "POST") return await create(req, ip);
    const slug = parts[1] ?? "";
    const action = parts[2] ?? "";
    if (!action && req.method === "GET") return await show(slug);
    const e = await find(slug);
    if (!e) return fail("No exhibition hangs here.", 404);
    if (action === "guestbook" && req.method === "POST") return await sign(e, req, ip);

    if (!owns(e, req)) return fail("That curator key doesn't open this exhibition.", 403);
    if (action === "owner" && req.method === "GET") return json({ ok: true });
    if (action === "lobby" && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      await db().sql`UPDATE exhibitions SET in_lobby = ${body.inLobby === true} WHERE id = ${e.id}`;
      return json({ ok: true });
    }
    if (action === "guestbook" && req.method === "DELETE") {
      const id = Number(parts[3]);
      await db().sql`DELETE FROM guestbook WHERE id = ${id} AND exhibition_id = ${e.id}`;
      return json({ ok: true });
    }
    if (!action && req.method === "DELETE") {
      if (e.is_demo) return fail("The demo exhibition stays on the wall.", 403);
      await db().sql`DELETE FROM exhibitions WHERE id = ${e.id}`;
      return json({ ok: true });
    }
    return fail("Not found", 404);
  } catch (err) {
    console.error(err);
    return fail("Something fell off the wall on our side. Try again in a moment.", 500);
  }
};

export const config: Config = { path: ["/api/*"] };
