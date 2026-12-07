export type Work = {
  id: number;
  room_id: number | null;
  position: number;
  month: number;
  moment: string;
  title: string;
  medium: string;
  placard: string;
  palette: string;
  motif: string;
  mood: number;
};
export type Room = { id: number; position: number; name: string; intro: string };
export type Note = { id: number; work_id: number | null; visitor: string; note: string; created_at: string };
export type Exhibition = {
  id: number;
  slug: string;
  artist: string;
  year: number;
  title: string;
  wall_text: string;
  curator_note: string;
  centerpiece: number;
  in_lobby: boolean;
  is_demo: boolean;
  visits: number;
};
export type Show = { exhibition: Exhibition; rooms: Room[]; works: Work[]; guestbook: Note[]; notes: number };

export async function api<T>(path: string, opts: { method?: string; body?: unknown; key?: string } = {}): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: { ...(opts.body ? { "content-type": "application/json" } : {}), ...(opts.key ? { "x-owner-key": opts.key } : {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({ error: "Unexpected response from the server." }));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const ownerKey = {
  get: (slug: string) => localStorage.getItem(`retro:key:${slug}`) ?? "",
  set: (slug: string, key: string) => localStorage.setItem(`retro:key:${slug}`, key),
  drop: (slug: string) => localStorage.removeItem(`retro:key:${slug}`),
};

export function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
