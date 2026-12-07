import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, MONTHS, ownerKey } from "../api";

type Row = { month: number; text: string };

const SAMPLE: Row[] = [
  { month: 1, text: "Quit the agency job I'd had for six years, on a Tuesday, by accident mid-sentence" },
  { month: 3, text: "First paying client for the studio. Celebrated with gas-station sushi in the car" },
  { month: 4, text: "Learned to make bread. Eleven failed loaves, then one good one I photographed like a newborn" },
  { month: 6, text: "Two weeks in Lisbon with my sister, the first trip just us since we were kids" },
  { month: 8, text: "The studio almost ran out of money. Sold my road bike to make rent" },
  { month: 9, text: "Dad's surgery went fine. Slept in a hospital chair holding a vending machine coffee" },
  { month: 10, text: "Ran my first 10k, slowly, behind a man dressed as a banana" },
  { month: 11, text: "Hired the studio's first employee, Noor. Bought a second chair" },
  { month: 12, text: "Wrote this list on the train home and realised it was a good year" },
];
const STEPS = ["Unpacking the crates", "Reading every moment twice", "Grouping your year into rooms", "Writing the placards", "Mixing paint for the artworks", "Hanging the show"];

export default function Create() {
  const nav = useNavigate();
  const [artist, setArtist] = useState("");
  const [rows, setRows] = useState<Row[]>([
    { month: 1, text: "" },
    { month: 4, text: "" },
    { month: 7, text: "" },
    { month: 10, text: "" },
  ]);
  const [inLobby, setInLobby] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!busy) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3000);
    return () => clearInterval(t);
  }, [busy]);

  const filled = rows.filter((r) => r.text.trim().length >= 3);
  const set = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await api<{ slug: string; ownerKey: string }>("exhibitions", { body: { artist, moments: filled, inLobby } });
      ownerKey.set(r.slug, r.ownerKey);
      nav(`/x/${r.slug}?opening=1#${r.ownerKey}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (busy) {
    return (
      <section className="wrap narrow pad center">
        <div className="hanging">
          <div className="frame-anim" />
          <h2>Hanging your show…</h2>
          <ol className="progress">
            {STEPS.map((s, i) => (
              <li key={s} className={i < step ? "done" : i === step ? "now" : ""}>{s}</li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap narrow pad">
      <p className="eyebrow">New exhibition · 2026</p>
      <h1>Hang your year.</h1>
      <p className="lede">One line per moment. Big or tiny, both work: the curator likes a small Tuesday as much as a wedding. Four to twelve moments.</p>
      <form onSubmit={submit} className="form">
        <label>
          Artist (that's you)
          <input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="Sam Rivera" maxLength={40} required />
        </label>
        <div className="row between">
          <span className="label">Moments</span>
          <button type="button" className="link" onClick={() => setRows(SAMPLE)}>Use a sample year</button>
        </div>
        <div className="moments">
          {rows.map((r, i) => (
            <div key={i} className="moment">
              <select value={r.month} onChange={(e) => set(i, { month: Number(e.target.value) })} aria-label="Month">
                {MONTHS.map((m, k) => (
                  <option key={m} value={k + 1}>{m.slice(0, 3)}</option>
                ))}
              </select>
              <input value={r.text} onChange={(e) => set(i, { text: e.target.value })} placeholder="What happened, in your own words" maxLength={220} aria-label="Moment" />
              <button type="button" className="x" onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))} disabled={rows.length <= 4} aria-label="Remove moment">×</button>
            </div>
          ))}
        </div>
        {rows.length < 12 && (
          <button type="button" className="btn btn-ghost btn-small add" onClick={() => setRows((rs) => [...rs, { month: Math.min(12, (rs.at(-1)?.month ?? 0) + 1), text: "" }])}>
            + Add a moment
          </button>
        )}
        <label className="check">
          <input type="checkbox" checked={inLobby} onChange={(e) => setInLobby(e.target.checked)} />
          <span>Show my exhibition in the public lobby (and let the Collective Wing read it). Off: only people with the link can visit.</span>
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={filled.length < 4 || !artist.trim()}>
          Open my exhibition ({filled.length} work{filled.length === 1 ? "" : "s"})
        </button>
      </form>
    </section>
  );
}
