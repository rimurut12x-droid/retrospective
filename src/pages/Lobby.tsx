import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Art } from "../components/Art";

type LobbyShow = {
  slug: string;
  artist: string;
  year: number;
  title: string;
  visits: number;
  is_demo: boolean;
  notes: number;
  works: { id: number; palette: string; motif: string; mood: number }[];
};
type LobbyData = { shows: LobbyShow[]; stats: { exhibitions: number; works: number; visits: number; notes: number } };
type CollectiveData =
  | { ready: false; needed: number }
  | { ready: true; body: { title: string; wall_text: string; threads: { name: string; note: string }[] }; show_count: number };

export default function Lobby() {
  const [data, setData] = useState<LobbyData | null>(null);
  const [wing, setWing] = useState<CollectiveData | null>(null);
  useEffect(() => {
    api<LobbyData>("lobby").then(setData).catch(() => {});
    api<CollectiveData>("collective").then(setWing).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero wrap">
        <p className="eyebrow">Now open · The 2026 season</p>
        <h1 className="hero-title">
          Your year,
          <br />
          <em>hung like a museum show.</em>
        </h1>
        <p className="lede">
          Give us four to twelve moments from your 2026: the trip, the move, the small Tuesday that changed everything. Our AI curator titles the
          exhibition, writes the wall text, groups your year into rooms, writes a placard for every work and commissions an abstract piece for each
          one. Friends sign the guestbook.
        </p>
        <div className="row gap">
          <Link to="/new" className="btn">Curate my year</Link>
          {data?.shows[0] && <Link to={`/x/${data.shows[0].slug}`} className="btn btn-ghost">Walk through a show</Link>}
        </div>
        {data && (
          <p className="mono stats">
            {data.stats.exhibitions} exhibitions · {data.stats.works} works on the walls · {data.stats.visits} visits · {data.stats.notes} guestbook notes
          </p>
        )}
      </section>

      <section className="wrap">
        <div className="section-head">
          <h2>Now showing</h2>
          <p className="muted small">Exhibitions their artists chose to show in the lobby.</p>
        </div>
        <div className="shows">
          {data?.shows.map((s) => (
            <Link key={s.slug} to={`/x/${s.slug}`} className="show-card">
              <div className="show-strip">
                {s.works.slice(0, 5).map((w) => (
                  <Art key={w.id} seed={String(w.id)} palette={w.palette} motif={w.motif} mood={w.mood} />
                ))}
              </div>
              <div className="show-meta">
                <h3>{s.title}</h3>
                <p className="small muted">{s.artist}, {s.year} · {s.works.length} works · {s.notes} notes</p>
              </div>
            </Link>
          ))}
          {data && data.shows.length === 0 && <p className="muted">The lobby is empty. Be the first to hang a show.</p>}
        </div>
      </section>

      <section className="wrap wing">
        <p className="eyebrow">Gallery 0 · The Collective Wing</p>
        {wing?.ready ? (
          <>
            <h2 className="wing-title">{wing.body.title}</h2>
            <p className="wing-text">{wing.body.wall_text}</p>
            <div className="threads">
              {wing.body.threads.map((t, i) => (
                <div key={i} className="thread">
                  <p className="mono small">Thread {String(i + 1).padStart(2, "0")}</p>
                  <h3>{t.name}</h3>
                  <p className="small">{t.note}</p>
                </div>
              ))}
            </div>
            <p className="mono small muted">Read by the curator from {wing.show_count} public exhibitions. It rewrites itself as new shows open.</p>
          </>
        ) : (
          <>
            <h2 className="wing-title">What 2026 was, for everyone</h2>
            <p className="wing-text muted">
              When enough people show their year in the lobby, the curator reads every exhibition together and hangs one room about the year we all
              had. {wing && !wing.ready && wing.needed > 0 ? `${wing.needed} more public show${wing.needed === 1 ? "" : "s"} to go.` : ""}
            </p>
          </>
        )}
      </section>
    </>
  );
}
