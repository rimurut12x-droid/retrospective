import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { loadFont as loadSerif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { CLIPS, WORDS, SCENES as AT, END } from "./words";

const { fontFamily: SERIF } = loadSerif("normal", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: SERIF_I } = loadSerif("italic", { weights: ["400"], subsets: ["latin"] });
const { fontFamily: SANS } = loadInter("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });
const { fontFamily: MONO } = loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] });

export const FPS = 30;
const VO = 0.4;
const fr = (t: number) => Math.round((t + VO) * FPS);
export const DURATION = fr(END) + Math.round(3.2 * FPS);

// Museum palette: gallery wall, ink, signage red.
const C = { wall: "#F6F4EF", wall2: "#ECE8DF", card: "#FFFEFB", ink: "#161513", ink2: "#4A4640", muted: "#8A847A", line: "#DCD6CA", red: "#D6312B", marker: "#F7E27C" };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);
const prog = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });
const pop = (t: number, at: number, damping = 13) =>
  spring({ frame: Math.round((t - at) * FPS), fps: FPS, config: { damping, stiffness: 170, mass: 0.8 } });
const useT = (from: number) => (useCurrentFrame() + from) / FPS - VO;
const W = (word: string, after: number) =>
  WORDS.find((w) => w.s >= after && w.t.replace(/[^A-Za-z0-9-]/g, "").toLowerCase().startsWith(word.toLowerCase()))?.s ?? after;

/* ---------- captions ---------- */
const SENTENCES = (() => {
  const out: { s: number; words: { t: string; s: number; e: number }[] }[] = [];
  let cur: { t: string; s: number; e: number }[] = [];
  for (const w of WORDS) {
    cur.push(w);
    if (/[.!?:]$/.test(w.t) || cur.length >= 9) {
      out.push({ s: cur[0].s, words: cur });
      cur = [];
    }
  }
  if (cur.length) out.push({ s: cur[0].s, words: cur });
  return out;
})();

const Captions: React.FC = () => {
  const t = useT(0);
  const i = SENTENCES.findIndex((x, k) => t >= x.s - 0.05 && t < (SENTENCES[k + 1]?.s ?? 99) - 0.05);
  if (i < 0 || t > END) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 10, padding: "0 180px" }}>
      {SENTENCES[i].words.map((w, k) => {
        const p = pop(t, w.s - 0.04, 15);
        const live = t >= w.s - 0.02 && t <= w.e + 0.12;
        return (
          <span key={k} style={{ fontFamily: SANS, fontWeight: 700, fontSize: 40, letterSpacing: "-0.015em", color: C.ink, opacity: p, transform: `translateY(${(1 - p) * 14}px)`, background: live ? C.marker : "transparent", padding: "1px 9px", borderRadius: 6 }}>
            {w.t}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- pieces ---------- */
const Tag: React.FC<{ children: React.ReactNode; t: number; at: number; tone?: "red" | "ink" }> = ({ children, t, at, tone = "red" }) => {
  const p = pop(t, at, 12);
  return (
    <div style={{ display: "inline-flex", alignItems: "center", background: tone === "red" ? C.red : C.ink, color: "#fff", fontFamily: MONO, fontWeight: 500, fontSize: 24, letterSpacing: "0.06em", padding: "10px 20px", opacity: p, transform: `translateX(${(1 - p) * 30}px)`, boxShadow: "0 12px 30px -12px rgba(20,15,10,.5)" }}>
      {children}
    </div>
  );
};
const Labels: React.FC<{ t: number; items: { at: number; text: React.ReactNode; tone?: "red" | "ink" }[] }> = ({ t, items }) => (
  <div style={{ position: "absolute", right: 120, top: 92, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
    {items.map((it, i) => (
      <Tag key={i} t={t} at={it.at} tone={it.tone}>{it.text}</Tag>
    ))}
  </div>
);

type Region = { x: number; y: number; w: number };
const BOX_W = 1500;
const BOX_H = (BOX_W * 9) / 16;
// A framed window onto a real 1600×900 app screenshot, panning/zooming between two regions.
const Shot: React.FC<{ src: string; t: number; a: number; b: number; from: Region; to?: Region; enter?: number }> = ({ src, t, a, b, from, to = from, enter }) => {
  const p = prog(t, a, b);
  const r = { x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p, w: from.w + (to.w - from.w) * p };
  const s = BOX_W / r.w;
  const e = enter === undefined ? 1 : pop(t, enter, 16);
  return (
    <div style={{ position: "absolute", left: (1920 - BOX_W) / 2, top: 54, width: BOX_W, height: BOX_H, overflow: "hidden", background: C.wall, outline: `14px solid ${C.ink}`, boxShadow: "0 50px 90px -40px rgba(20,15,10,.6)", opacity: e, transform: `translateY(${(1 - e) * 40}px) scale(${0.97 + 0.03 * e})` }}>
      <Img src={staticFile(`shots/${src}.png`)} style={{ position: "absolute", width: 1600 * s, height: 900 * s, left: -r.x * s, top: -r.y * s }} />
    </div>
  );
};

const Fade: React.FC<{ t: number; a: number; b?: number; children: React.ReactNode }> = ({ t, a, b = 999, children }) => {
  const o = Math.min(prog(t, a, a + 0.35), 1 - prog(t, b - 0.3, b));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/* ---------- scenes ---------- */
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const stats = [
    { n: "48,213", l: "minutes listened", at: W("Minutes", 0) },
    { n: "2.1M", l: "steps walked", at: W("Steps", 0) },
    { n: "#1", l: "top genre: indie", at: W("Steps", 0) + 0.6 },
  ];
  const card = pop(t, 0.3);
  const strike = prog(t, W("None", 0), W("None", 0) + 0.6);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 1100, background: "linear-gradient(135deg,#3B2BD6,#D62B8A)", borderRadius: 34, padding: "50px 64px", color: "#fff", opacity: card, transform: `scale(${0.85 + 0.15 * card}) rotate(${-1.5 * card}deg)`, boxShadow: "0 50px 90px -40px rgba(40,10,60,.6)", position: "relative" }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, opacity: 0.85 }}>Your 2026 Wrapped</div>
        <div style={{ display: "flex", gap: 50, marginTop: 30 }}>
          {stats.map((s, i) => {
            const p = pop(t, s.at, 11);
            return (
              <div key={i} style={{ opacity: p, transform: `translateY(${(1 - p) * 30}px)` }}>
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 96, letterSpacing: "-0.04em" }}>{s.n}</div>
                <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 28, opacity: 0.85 }}>{s.l}</div>
              </div>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 40, top: "52%", height: 10, width: `${strike * 92}%`, background: C.red, transform: "rotate(-4deg)" }} />
      </div>
    </AbsoluteFill>
  );
};

const Title: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const p = pop(t, at);
  const s = pop(t, W("your", at) - 0.1);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 20 }}>
      <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: "0.3em", color: C.red, opacity: p }}>NOW OPEN · THE 2026 SEASON</div>
      <div style={{ fontFamily: SERIF, fontSize: 210, color: C.ink, letterSpacing: "-0.02em", lineHeight: 1, opacity: p, transform: `scale(${0.85 + 0.15 * p})` }}>
        Retrospective<span style={{ color: C.red }}>.</span>
      </div>
      <div style={{ fontFamily: SERIF_I, fontStyle: "italic", fontSize: 64, color: C.ink2, opacity: s, transform: `translateY(${(1 - s) * 20}px)` }}>your year, hung like a museum show</div>
    </AbsoluteFill>
  );
};

const Close: React.FC<{ t: number; at: number }> = ({ t, at }) => {
  const p = pop(t, at);
  const u = pop(t, at + 1.4);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 30 }}>
      <div style={{ fontFamily: SERIF, fontSize: 170, color: C.ink, letterSpacing: "-0.02em", opacity: p, transform: `scale(${0.9 + 0.1 * p})`, lineHeight: 1 }}>
        Retrospective<span style={{ color: C.red }}>.</span>
      </div>
      <div style={{ fontFamily: SERIF_I, fontStyle: "italic", fontSize: 60, color: C.ink2, opacity: p }}>Your year deserves a proper show.</div>
      <div style={{ fontFamily: MONO, fontSize: 40, color: C.red, opacity: u, transform: `translateY(${(1 - u) * 16}px)` }}>retrospective-2026.netlify.app</div>
      <div style={{ display: "flex", gap: 14, opacity: u }}>
        <span style={{ fontFamily: MONO, fontSize: 24, background: C.ink, color: "#fff", padding: "8px 18px" }}>Netlify AI Gateway</span>
        <span style={{ fontFamily: MONO, fontSize: 24, background: C.red, color: "#fff", padding: "8px 18px" }}>Netlify Database</span>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- main ---------- */
export const Retro: React.FC = () => {
  const t = useT(0);
  const S = AT;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1200px 500px at 50% -10%, #FFF6DA 0%, transparent 60%), ${C.wall}` }}>
      <Audio src={staticFile("music.mp3")} volume={(f) => interpolate(f, [0, 20, DURATION - 60, DURATION], [0, 0.13, 0.13, 0], clamp)} />
      {CLIPS.map((c, i) => (
        <Sequence key={i} from={fr(c.at)}>
          <Audio src={staticFile(c.src)} volume={1} />
        </Sequence>
      ))}

      <Fade t={t} a={-1} b={S.title}><Hook t={t} /></Fade>
      <Fade t={t} a={S.title} b={S.create}><Title t={t} at={S.title + 0.1} /></Fade>

      <Fade t={t} a={S.create} b={S.entrance}>
        {t < W("Netlify", S.create) ? (
          <Shot src="create-moments" t={t} a={S.create + 0.6} b={S.create + 3.4} from={{ x: 0, y: 0, w: 1600 }} to={{ x: 300, y: 120, w: 1000 }} enter={S.create} />
        ) : (
          <Shot src="hanging" t={t} a={0} b={1} from={{ x: 300, y: 40, w: 1000 }} />
        )}
        <Labels t={t} items={[{ at: W("four", S.create), text: "4 to 12 moments" }, { at: W("Netlify", S.create), text: "Netlify AI Gateway · claude-haiku-5-5", tone: "ink" }]} />
      </Fade>

      <Fade t={t} a={S.entrance} b={S.rooms}>
        <Shot src="opening" t={t} a={S.entrance + 0.8} b={S.entrance + 4.5} from={{ x: 160, y: 150, w: 1300 }} to={{ x: 160, y: 168, w: 1300 }} enter={S.entrance} />
        <Labels t={t} items={[{ at: W("titles", S.entrance), text: "title" }, { at: W("wall", S.entrance), text: "wall text" }, { at: W("curator", S.entrance), text: "curator note", tone: "ink" }]} />
      </Fade>

      <Fade t={t} a={S.rooms} b={S.center}>
        {t < W("Every", S.rooms) ? (
          <Shot src="room1" t={t} a={S.rooms + 0.3} b={S.rooms + 3} from={{ x: 100, y: 0, w: 1400 }} to={{ x: 100, y: 60, w: 1400 }} enter={S.rooms} />
        ) : (
          <Shot src="room1" t={t} a={W("Every", S.rooms)} b={W("Every", S.rooms) + 3} from={{ x: 100, y: 60, w: 1400 }} to={{ x: 160, y: 210, w: 1000 }} />
        )}
        <Labels t={t} items={[{ at: W("rooms", S.rooms), text: "rooms by meaning, not month" }, { at: W("placard", S.rooms), text: "placard + medium per work" }, { at: W("artwork", S.rooms), text: "palette · motif · mood → art", tone: "ink" }]} />
      </Fade>

      <Fade t={t} a={S.center} b={S.guest}>
        <Shot src="centerpiece" t={t} a={S.center + 0.4} b={S.center + 4} from={{ x: 0, y: 80, w: 1600 }} to={{ x: 400, y: 150, w: 950 }} enter={S.center} />
        <Labels t={t} items={[{ at: W("centerpiece", S.center), text: "CENTERPIECE" }]} />
      </Fade>

      <Fade t={t} a={S.guest} b={S.wing}>
        <Shot src="guestbook" t={t} a={S.guest + 0.3} b={S.guest + 3.5} from={{ x: 100, y: 60, w: 1300 }} to={{ x: 140, y: 160, w: 1000 }} enter={S.guest} />
        <Labels t={t} items={[{ at: W("guestbook", S.guest), text: "notes on a show or one work" }, { at: W("Netlify", S.guest), text: "Netlify Database · Postgres", tone: "ink" }]} />
      </Fade>

      <Fade t={t} a={S.wing} b={S.close}>
        <Shot src="lobby-wing" t={t} a={S.wing + 0.3} b={S.wing + 4.5} from={{ x: 130, y: 0, w: 1340 }} to={{ x: 130, y: 60, w: 1340 }} enter={S.wing} />
        <Labels t={t} items={[{ at: W("reads", S.wing), text: "every public show → AI Gateway" }, { at: W("year", S.wing + 2), text: "one room for everyone", tone: "ink" }]} />
      </Fade>

      <Fade t={t} a={S.close}><Close t={t} at={S.close + 0.1} /></Fade>
      <Captions />
    </AbsoluteFill>
  );
};
