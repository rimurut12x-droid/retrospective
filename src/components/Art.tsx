// Deterministic abstract artwork: the AI curator picks palette, motif and mood;
// the moment's own text seeds the composition, so every work is unique and stable.
import { memo } from "react";

export const PALETTE: Record<string, { bg: string; c: string[] }> = {
  ember: { bg: "#2a1610", c: ["#e8552d", "#f2a541", "#f6d8a8", "#8c2f1b"] },
  tide: { bg: "#0f2433", c: ["#2f7fa8", "#7cc6d6", "#e9f1ee", "#1b4d6b"] },
  moss: { bg: "#18241a", c: ["#5f8a4a", "#b7c98a", "#efe9d2", "#2f4d2b"] },
  dusk: { bg: "#1f1830", c: ["#7a5ca8", "#e48aa0", "#f6c9a6", "#3d2f63"] },
  snow: { bg: "#ecebe6", c: ["#9aa7b4", "#3b4a5a", "#d5d9dc", "#c4573a"] },
  citrus: { bg: "#fbf3d9", c: ["#f2b705", "#f27405", "#2a7f62", "#1d1b17"] },
  ink: { bg: "#f2efe8", c: ["#1d1b17", "#55504a", "#a39d93", "#b53a26"] },
  rose: { bg: "#f7e4e1", c: ["#d9667b", "#8e2f4a", "#f3b6a0", "#3b2a33"] },
};

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Props = { seed: string; palette: string; motif: string; mood: number };

function shapes({ seed, palette, motif, mood }: Props) {
  const r = rng(seed + motif);
  const p = PALETTE[palette] ?? PALETTE.ink;
  const pick = () => p.c[Math.floor(r() * p.c.length)];
  const energy = 0.4 + mood / 100; // 0.4 .. 1.4
  const W = 600;
  const H = 750;
  const out: React.ReactNode[] = [];
  const k = (i: number) => `${motif}-${i}`;

  switch (motif) {
    case "orbits": {
      const cx = 200 + r() * 200;
      const cy = 260 + r() * 240;
      const n = Math.round(5 + energy * 6);
      for (let i = 0; i < n; i++) {
        const rad = 40 + i * (26 + r() * 18);
        out.push(<circle key={k(i)} cx={cx} cy={cy} r={rad} fill="none" stroke={pick()} strokeWidth={2 + r() * 10 * energy} strokeDasharray={r() > 0.5 ? `${4 + r() * 40} ${6 + r() * 30}` : undefined} opacity={0.85} />);
      }
      out.push(<circle key={k(99)} cx={cx + (r() - 0.5) * 80} cy={cy + (r() - 0.5) * 80} r={18 + r() * 30} fill={p.c[0]} />);
      break;
    }
    case "strata": {
      let y = 0;
      let i = 0;
      while (y < H) {
        const h = 20 + r() * 90 / energy;
        const amp = 10 + r() * 50 * energy;
        const d = `M0 ${y} Q ${W * 0.3} ${y - amp} ${W * 0.55} ${y + amp * 0.3} T ${W} ${y} V ${y + h} H 0 Z`;
        out.push(<path key={k(i++)} d={d} fill={pick()} opacity={0.92} />);
        y += h * 0.8;
      }
      break;
    }
    case "grid": {
      const cols = Math.round(3 + energy * 4);
      const cell = W / cols;
      const rows = Math.ceil(H / cell);
      for (let x = 0; x < cols; x++)
        for (let y = 0; y < rows; y++) {
          const v = r();
          if (v < 0.25) continue;
          const pad = 6 + r() * 14;
          const sh = r();
          const col = pick();
          if (sh < 0.5) out.push(<rect key={k(x * 99 + y)} x={x * cell + pad} y={y * cell + pad} width={cell - pad * 2} height={cell - pad * 2} fill={col} rx={r() * 12} />);
          else if (sh < 0.8) out.push(<circle key={k(x * 99 + y)} cx={x * cell + cell / 2} cy={y * cell + cell / 2} r={cell / 2 - pad} fill={col} />);
          else out.push(<path key={k(x * 99 + y)} d={`M${x * cell + pad} ${y * cell + cell - pad} L ${x * cell + cell - pad} ${y * cell + pad} L ${x * cell + cell - pad} ${y * cell + cell - pad} Z`} fill={col} />);
        }
      break;
    }
    case "waves": {
      const n = Math.round(10 + energy * 12);
      for (let i = 0; i < n; i++) {
        const y = (H / n) * i + 20;
        const a = 10 + r() * 40 * energy;
        const f = 1 + Math.floor(r() * 3);
        let d = `M -20 ${y}`;
        for (let x = 0; x <= W + 40; x += 20) d += ` L ${x} ${y + Math.sin((x / W) * Math.PI * 2 * f + i * 0.6) * a}`;
        out.push(<path key={k(i)} d={d} fill="none" stroke={pick()} strokeWidth={3 + r() * 12} strokeLinecap="round" opacity={0.9} />);
      }
      break;
    }
    case "bloom": {
      const cx = W / 2 + (r() - 0.5) * 120;
      const cy = H / 2 + (r() - 0.5) * 160;
      const petals = Math.round(6 + energy * 8);
      for (let layer = 0; layer < 3; layer++) {
        const len = 260 - layer * 70;
        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * Math.PI * 2 + layer * 0.3;
          const x = cx + Math.cos(a) * len * 0.5;
          const y = cy + Math.sin(a) * len * 0.5;
          out.push(<ellipse key={k(layer * 100 + i)} cx={x} cy={y} rx={len * 0.42} ry={len * 0.14} transform={`rotate(${(a * 180) / Math.PI} ${x} ${y})`} fill={p.c[(layer + i) % p.c.length]} opacity={0.75} />);
        }
      }
      out.push(<circle key={k(999)} cx={cx} cy={cy} r={34} fill={p.bg} />);
      break;
    }
    case "shards": {
      const n = Math.round(8 + energy * 14);
      for (let i = 0; i < n; i++) {
        const x = r() * W;
        const y = r() * H;
        const s = 60 + r() * 220 / energy;
        const pts = [0, 1, 2].map(() => `${x + (r() - 0.5) * s * 2},${y + (r() - 0.5) * s * 2}`).join(" ");
        out.push(<polygon key={k(i)} points={pts} fill={pick()} opacity={0.88} />);
      }
      break;
    }
    case "horizon": {
      const hy = 300 + r() * 250;
      const sun = 60 + r() * 90;
      out.push(<circle key={k(0)} cx={150 + r() * 300} cy={hy - sun * (0.2 + r() * 0.6)} r={sun} fill={p.c[0]} />);
      for (let i = 0; i < 7; i++) {
        out.push(<rect key={k(i + 1)} x={0} y={hy + i * (14 + i * 6)} width={W} height={8 + i * 5} fill={p.c[(i % (p.c.length - 1)) + 1]} opacity={0.9 - i * 0.07} />);
      }
      break;
    }
    default: {
      // threads
      const n = Math.round(14 + energy * 20);
      for (let i = 0; i < n; i++) {
        const x1 = r() * W;
        const x2 = r() * W;
        const d = `M ${x1} -10 C ${x1 + (r() - 0.5) * 400} ${H * 0.3}, ${x2 + (r() - 0.5) * 400} ${H * 0.7}, ${x2} ${H + 10}`;
        out.push(<path key={k(i)} d={d} fill="none" stroke={pick()} strokeWidth={1.5 + r() * 6} opacity={0.85} />);
      }
    }
  }
  return { bg: p.bg, out };
}

export const Art = memo(function Art(props: Props & { className?: string; title?: string }) {
  const { bg, out } = shapes(props);
  return (
    <svg viewBox="0 0 600 750" className={props.className} role="img" aria-label={props.title ?? "Abstract artwork"} preserveAspectRatio="xMidYMid slice">
      <rect width="600" height="750" fill={bg} />
      {out}
    </svg>
  );
});
