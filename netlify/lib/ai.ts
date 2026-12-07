import Anthropic from "@anthropic-ai/sdk";

// Netlify AI Gateway injects ANTHROPIC_API_KEY and ANTHROPIC_BASE_URL into every
// function, so the official SDK needs no key or config here.
const MODEL = "claude-haiku-5-5";

let client: Anthropic | null = null;
const ai = () => (client ??= new Anthropic());

export const PALETTES = ["ember", "tide", "moss", "dusk", "snow", "citrus", "ink", "rose"] as const;
export const MOTIFS = ["orbits", "strata", "grid", "waves", "bloom", "shards", "horizon", "threads"] as const;

export type Moment = { month: number; text: string };
export type Curation = {
  title: string;
  wall_text: string;
  curator_note: string;
  centerpiece: number;
  rooms: { name: string; intro: string; works: number[] }[];
  works: { index: number; title: string; medium: string; placard: string; palette: string; motif: string; mood: number }[];
};
export type Collective = { title: string; wall_text: string; threads: { name: string; note: string }[] };

async function structured<T>(system: string, user: string, schema: Record<string, unknown>, maxTokens: number): Promise<T> {
  const res = await ai().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
    output_config: { format: { type: "json_schema", schema } },
  });
  if (res.stop_reason === "max_tokens") throw new Error("Model output was cut off");
  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("Model returned no JSON");
  return JSON.parse(text.slice(start, end + 1)) as T;
}

const str = { type: "string" };
const int = { type: "integer" };
const obj = (props: Record<string, unknown>) => ({ type: "object", properties: props, required: Object.keys(props), additionalProperties: false });
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function curate(input: { artist: string; year: number; moments: Moment[] }) {
  return structured<Curation>(
    `You are the chief curator of a small, warm, slightly witty museum. Today you hang a one-person retrospective: ${input.artist}'s year ${input.year}, told through the moments they sent you.
Write like a real museum (confident, specific, generous), never like a greeting card. No emojis. No clichés like "journey", "rollercoaster", "testament". Refer to the artist by name or "the artist", never with gendered pronouns.
Use only what the moments say; you may interpret, but never invent events, people or places.
- "title": the exhibition title, 2 to 6 words, evocative (e.g. "Small Hours, Long Light").
- "wall_text": the entrance wall text, 70 to 110 words, about what this year was really about.
- "curator_note": one dry, affectionate sentence signed by the curator, max 25 words.
- "rooms": group the works into 2 to 4 rooms by theme (not by month). Each room has a "name" (2 to 4 words) and an "intro" (1 to 2 sentences). "works" lists the moment indexes in hanging order. Every index appears in exactly one room.
- "works": one per moment, same "index". "title" is the artwork title (1 to 6 words, may be playful). "medium" is a museum-style medium line made of the moment's real materials (e.g. "Airport floor, borrowed charger, 4 a.m. light"). "placard" is 2 to 3 sentences that make the small moment feel significant. "palette" and "motif" pick the abstract artwork's look to match the feeling. "mood" is 0 (quiet, heavy) to 100 (bright, wild).
- "centerpiece": the index of the moment the year was secretly about.
Keep it tight: placards max 60 words, room intros max 35 words. Output each work exactly once.`,
    `Artist: ${input.artist}
Year: ${input.year}
Moments:
${input.moments.map((m, i) => `${i}. [${MONTHS[m.month - 1]}] ${m.text}`).join("\n")}`,
    obj({
      title: str,
      wall_text: str,
      curator_note: str,
      centerpiece: int,
      rooms: { type: "array", items: obj({ name: str, intro: str, works: { type: "array", items: int } }) },
      works: {
        type: "array",
        items: obj({
          index: int,
          title: str,
          medium: str,
          placard: str,
          palette: { type: "string", enum: [...PALETTES] },
          motif: { type: "string", enum: [...MOTIFS] },
          mood: int,
        }),
      },
    }),
    7000,
  );
}

export function collectiveWing(year: number, shows: { artist: string; title: string; rooms: string[]; works: string[] }[]) {
  return structured<Collective>(
    `You curate "The Collective Wing": one room that reads every public retrospective in the museum and says what ${year} was like for all of these people together.
Write like a museum, specific and warm, no emojis, no clichés. Only use what the shows contain. Do not single out or quote any one person by name.
- "title": 2 to 6 words.
- "wall_text": 60 to 90 words on what the year looked like across everyone.
- "threads": 3 to 5 recurring threads, each with a short "name" (2 to 4 words) and a "note" (one sentence, may mention how many shows touch it).`,
    shows.map((s, i) => `Show ${i + 1}: "${s.title}" | rooms: ${s.rooms.join(", ")} | works: ${s.works.join("; ")}`).join("\n"),
    obj({ title: str, wall_text: str, threads: { type: "array", items: obj({ name: str, note: str }) } }),
    1500,
  );
}
