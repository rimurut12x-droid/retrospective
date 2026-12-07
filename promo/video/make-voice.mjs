// Narration with the macOS "Samantha" voice: one clip per sentence, laid end to end with short
// pauses. Writes src/words.ts: CLIPS (audio placement), WORDS (caption timings), SCENES (start of each scene).
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const RATE = process.env.RATE || '185';
// [scene, caption text, spoken text (optional)]
const S = [
  ['hook', 'Every December, apps turn your year into a stats slide.'],
  ['hook', 'Minutes listened. Steps walked. None of it is what the year was about.'],
  ['title', 'This is Retrospective: your year, hung like a museum show.'],
  ['create', 'Write four to twelve moments from your year. Big or tiny, both work.'],
  ['create', 'Netlify AI Gateway becomes the curator.'],
  ['entrance', 'It titles the exhibition, writes the wall text, and adds a dry little curator note.'],
  ['rooms', 'Your year is grouped into rooms by meaning, not by month.'],
  ['rooms', 'Every moment gets a placard, and its own abstract artwork.'],
  ['center', 'One work is the centerpiece: the moment the year was secretly about.'],
  ['guest', 'Friends walk through and sign the guestbook, all stored in Netlify Database.'],
  ['wing', 'And the Collective Wing reads every public show, and hangs one room about the year we all had.'],
  ['close', 'Retrospective. Your year deserves a proper show.'],
];

mkdirSync('public/vo', { recursive: true });
const clips = [];
const words = [];
const scenes = {};
let t = 0.3;
let prevScene = null;
S.forEach(([scene, text, spoken], i) => {
  if (prevScene && scene !== prevScene) t += 0.55;
  if (!(scene in scenes)) scenes[scene] = Number(Math.max(0, t - 0.25).toFixed(3));
  prevScene = scene;
  const aiff = `/tmp/rt_vo_${i}.aiff`;
  const wav = `public/vo/s${String(i).padStart(2, '0')}.wav`;
  execFileSync('say', ['-v', 'Samantha', '-r', RATE, '-o', aiff, spoken || text]);
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@44100', aiff, wav]);
  const dur = Number(/estimated duration: ([\d.]+)/.exec(execFileSync('afinfo', [wav]).toString())[1]);
  clips.push({ src: wav.replace('public/', ''), at: Number(t.toFixed(3)), dur: Number(dur.toFixed(3)) });
  const ws = text.split(' ');
  const weight = ws.map((w) => w.replace(/[^A-Za-z0-9]/g, '').length + 2);
  const total = weight.reduce((a, b) => a + b, 0);
  const pad = Math.min(0.12, dur * 0.05);
  let x = t + pad;
  ws.forEach((w, k) => {
    const d = (weight[k] / total) * (dur - 2 * pad);
    words.push({ t: w, s: Number(x.toFixed(3)), e: Number((x + d * 0.9).toFixed(3)) });
    x += d;
  });
  t += dur + 0.3;
});
console.log('narration ends at', t.toFixed(2), scenes);
writeFileSync('src/words.ts', `// Narration: macOS "Samantha" voice, one clip per sentence (make-voice.mjs). Word times are spread over each clip.\nexport const CLIPS = ${JSON.stringify(clips)};\nexport const WORDS = ${JSON.stringify(words)};\nexport const SCENES: Record<string, number> = ${JSON.stringify(scenes)};\nexport const END = ${t.toFixed(3)};\n`);
