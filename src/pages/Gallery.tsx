import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api, ago, MONTHS, ownerKey, type Note, type Show, type Work } from "../api";
import { Art } from "../components/Art";

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-small"
      onClick={() => {
        navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Copied" : label}
    </button>
  );
}

function Piece({ w, artist, year, center, notes, onNote }: { w: Work; artist: string; year: number; center: boolean; notes: number; onNote: () => void }) {
  return (
    <figure className={`piece ${center ? "center" : ""}`} id={`work-${w.id}`}>
      <div className="frame">
        <Art seed={String(w.id)} palette={w.palette} motif={w.motif} mood={w.mood} title={w.title} />
        {center && <span className="centerpiece-tag">Centerpiece</span>}
      </div>
      <figcaption className="placard">
        <p className="p-title">{w.title}</p>
        <p className="p-meta">{artist} · {MONTHS[w.month - 1]} {year}</p>
        <p className="p-medium">{w.medium}</p>
        <p className="p-text">{w.placard}</p>
        <p className="p-words">In the artist's words: “{w.moment}”</p>
        <button className="link" onClick={onNote}>{notes ? `${notes} note${notes === 1 ? "" : "s"} · ` : ""}Leave a note</button>
      </figcaption>
    </figure>
  );
}

export default function Gallery() {
  const { slug = "" } = useParams();
  const loc = useLocation();
  const nav = useNavigate();
  const opening = new URLSearchParams(loc.search).has("opening");
  const [key] = useState(() => {
    const fromHash = decodeURIComponent(loc.hash.replace(/^#/, ""));
    if (fromHash) ownerKey.set(slug, fromHash);
    return fromHash || ownerKey.get(slug);
  });
  const [isOwner, setIsOwner] = useState(false);
  const [show, setShow] = useState<Show | null>(null);
  const [error, setError] = useState("");
  const [visitor, setVisitor] = useState(() => localStorage.getItem("retro:visitor") ?? "");
  const [note, setNote] = useState("");
  const [noteWork, setNoteWork] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [noteErr, setNoteErr] = useState("");
  const bookRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Show>(`exhibitions/${slug}`).then(setShow).catch((e) => setError(e.message));
  }, [slug]);
  useEffect(() => {
    if (key) api(`exhibitions/${slug}/owner`, { key }).then(() => setIsOwner(true)).catch(() => {});
    // Drop the key from the address bar once it's saved locally.
    if (loc.hash) history.replaceState(null, "", loc.pathname + loc.search);
  }, [slug]);

  const notesByWork = useMemo(() => {
    const m = new Map<number, number>();
    show?.guestbook.forEach((g) => g.work_id && m.set(g.work_id, (m.get(g.work_id) ?? 0) + 1));
    return m;
  }, [show]);

  if (error) {
    return (
      <section className="wrap center pad">
        <p className="eyebrow">Gallery closed</p>
        <h1>Nothing hangs here.</h1>
        <p className="lede">{error}</p>
        <Link className="btn" to="/new">Hang your own year</Link>
      </section>
    );
  }
  if (!show) return <section className="wrap pad"><p className="mono muted">Turning on the gallery lights…</p></section>;

  const ex = show.exhibition;
  const workTitle = (id: number | null) => show.works.find((w) => w.id === id)?.title;
  const shareUrl = `${location.origin}/x/${ex.slug}`;
  const ownerUrl = `${shareUrl}#${key}`;

  async function sign(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setNoteErr("");
    localStorage.setItem("retro:visitor", visitor);
    try {
      const row = await api<Note>(`exhibitions/${slug}/guestbook`, { body: { visitor, note, workId: noteWork } });
      setShow((s) => (s ? { ...s, guestbook: [row, ...s.guestbook], notes: s.notes + 1 } : s));
      setNote("");
      setNoteWork(null);
    } catch (err) {
      setNoteErr((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  const noteFor = (id: number) => {
    setNoteWork(id);
    bookRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <article className="gallery">
      {isOwner && (
        <div className="owner wrap">
          {opening && <p><b>Your exhibition is open.</b> Send the link to anyone. This browser keeps your owner key; save the owner link to manage it elsewhere.</p>}
          <div className="row gap wrap-row">
            <Copy text={shareUrl} label="Copy visitor link" />
            <Copy text={ownerUrl} label="Copy owner link (private)" />
            <label className="check inline-check">
              <input
                type="checkbox"
                checked={ex.in_lobby}
                onChange={async (e) => {
                  const v = e.target.checked;
                  await api(`exhibitions/${slug}/lobby`, { key, body: { inLobby: v } });
                  setShow((s) => (s ? { ...s, exhibition: { ...s.exhibition, in_lobby: v } } : s));
                }}
              />
              <span>Show in the lobby</span>
            </label>
            {!ex.is_demo && (
              <button
                className="link danger"
                onClick={async () => {
                  if (!confirm("Take the whole exhibition down? Works, placards and guestbook are deleted for good.")) return;
                  await api(`exhibitions/${slug}`, { key, method: "DELETE" });
                  ownerKey.drop(slug);
                  nav("/");
                }}
              >
                Take down exhibition
              </button>
            )}
          </div>
        </div>
      )}

      <header className="entrance wrap">
        <p className="eyebrow">A retrospective · {ex.year}</p>
        <h1 className="ex-title">{ex.title}</h1>
        <p className="ex-artist">{ex.artist}</p>
        <div className="wall-text">
          <p>{ex.wall_text}</p>
          {ex.curator_note && <p className="curator">“{ex.curator_note}” <span>— The Curator</span></p>}
        </div>
        <nav className="floorplan" aria-label="Floor plan">
          {show.rooms.map((r, i) => (
            <a key={r.id} href={`#room-${r.id}`}>
              <span className="mono">Gallery {i + 1}</span> {r.name}
            </a>
          ))}
          <a href="#guestbook"><span className="mono">Exit</span> Guestbook ({show.notes})</a>
        </nav>
      </header>

      {show.rooms.map((r, i) => (
        <section key={r.id} className="room" id={`room-${r.id}`}>
          <div className="wrap room-head">
            <p className="mono room-n">Gallery {i + 1}</p>
            <h2>{r.name}</h2>
            <p className="room-intro">{r.intro}</p>
          </div>
          <div className="wall">
            {show.works
              .filter((w) => w.room_id === r.id)
              .map((w) => (
                <Piece key={w.id} w={w} artist={ex.artist} year={ex.year} center={w.id === ex.centerpiece} notes={notesByWork.get(w.id) ?? 0} onNote={() => noteFor(w.id)} />
              ))}
          </div>
        </section>
      ))}

      <section className="wrap guestbook" id="guestbook" ref={bookRef}>
        <p className="eyebrow">Exit · Guestbook</p>
        <h2>Sign the guestbook</h2>
        <form className="sign" onSubmit={sign}>
          {noteWork && (
            <p className="small">
              About <i>{workTitle(noteWork)}</i>{" "}
              <button type="button" className="link" onClick={() => setNoteWork(null)}>(whole show instead)</button>
            </p>
          )}
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={280} placeholder={`A note for ${ex.artist.split(" ")[0]}…`} />
          <div className="row gap">
            <input value={visitor} onChange={(e) => setVisitor(e.target.value)} placeholder="Your name (optional)" maxLength={40} />
            <button className="btn btn-small" disabled={sending || note.trim().length < 2}>{sending ? "Signing…" : "Sign"}</button>
          </div>
          {noteErr && <p className="error small">{noteErr}</p>}
        </form>
        <div className="notes">
          {show.guestbook.map((g) => (
            <div key={g.id} className="note">
              <p>{g.note}</p>
              <p className="small muted">
                {g.visitor || "A visitor"}
                {g.work_id ? <> on <i>{workTitle(g.work_id)}</i></> : null} · {ago(g.created_at)}
                {isOwner && (
                  <button
                    className="link danger small"
                    onClick={async () => {
                      await api(`exhibitions/${slug}/guestbook/${g.id}`, { key, method: "DELETE" });
                      setShow((s) => (s ? { ...s, guestbook: s.guestbook.filter((x) => x.id !== g.id), notes: s.notes - 1 } : s));
                    }}
                  >
                    {" "}remove
                  </button>
                )}
              </p>
            </div>
          ))}
          {show.guestbook.length === 0 && <p className="muted">No notes yet. Be the first to sign.</p>}
        </div>
        <p className="mono small muted visits">{ex.visits} visit{ex.visits === 1 ? "" : "s"} so far</p>
        <div className="exit-cta">
          <p>Had a year too?</p>
          <Link to="/new" className="btn">Hang yours</Link>
        </div>
      </section>
    </article>
  );
}
