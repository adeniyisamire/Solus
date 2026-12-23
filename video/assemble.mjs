/* Assemble the recorded per-scene screencast frames + narration into the final MP4.
 *
 * Inputs (from the recorder in record.mjs):
 *   $SOLUS_VIDEO_TMP/meta/<scene>.json   frame timestamps for each scene
 *   $SOLUS_VIDEO_TMP/frames/<scene>/*.jpg
 *   video/audio/narration_full.wav       voice track (built by build_timeline.py)
 *   video/timeline.json                  authoritative scene spans and total length
 *
 * Usage (from solus/):
 *   node video/assemble.mjs [output.mp4]
 * Set FFMPEG to override the ffmpeg executable path.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BASE = path.dirname(ROOT);
const TMP = process.env.SOLUS_VIDEO_TMP || 'C:/Users/Adeni/AppData/Local/Temp/opencode/solus_video';
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const OUT = path.resolve(process.argv[2] || path.join(TMP, 'Solus_Submission_Video.mp4'));
const TIMELINE = JSON.parse(fs.readFileSync(path.join(ROOT, 'timeline.json'), 'utf8'));

// Scene spans recorded by record.mjs (contiguous, covering [0, total]).
const SPANS = [
  ['s0', 0.00, 21.55], ['s1', 21.55, 38.25], ['s2', 38.25, 69.25], ['s2b', 69.25, 89.25],
  ['s3a', 89.25, 107.10], ['s3b', 107.10, 122.15], ['s4a', 122.15, 135.35], ['s4b', 135.35, 158.00],
  ['s5', 158.00, 196.45], ['s6', 196.45, 223.40], ['s7', 223.40, 234.63],
];

const asmDir = path.join(TMP, 'assembly');
fs.mkdirSync(asmDir, { recursive: true });
let manifest = 'ffconcat version 1.0\n';
let total = 0;
let totalFrames = 0;
for (const [id, start, end] of SPANS) {
  const meta = JSON.parse(fs.readFileSync(path.join(TMP, 'meta', `${id}.json`), 'utf8'));
  const durMs = Math.round((end - start) * 1000);
  if (meta.durMs !== durMs) throw new Error(`${id}: meta durMs ${meta.durMs} != expected ${durMs}`);
  if (!meta.frames.length) throw new Error(`${id}: no frames`);
  if ((meta.errors || []).length) throw new Error(`${id}: recorder reported errors: ${meta.errors.join('; ')}`);
  const files = meta.frames.map((f) => path.join(TMP, 'frames', id, f.f).replace(/\\/g, '/'));
  for (const f of files) if (!fs.existsSync(f)) throw new Error(`${id}: missing frame ${f}`);
  const ts = meta.frames.map((f) => f.t);
  for (let i = 0; i < ts.length; i++) {
    // Frame i is shown from its capture time until the next capture time.
    // Frame 0 is held from t=0 so every scene lines up with its narration start.
    let durSec;
    if (ts.length === 1) durSec = durMs / 1000;
    else if (i === 0) durSec = ts[1] / 1000;
    else if (i < ts.length - 1) durSec = (ts[i + 1] - ts[i]) / 1000;
    else durSec = (durMs - ts[i]) / 1000;
    if (!(durSec > 0)) throw new Error(`${id}: non-positive duration at frame ${i}: ${durSec}`);
    manifest += `file '${files[i]}'\nduration ${durSec.toFixed(6)}\n`;
    total += durSec;
  }
  // The concat demuxer ignores the final entry's duration unless the file is repeated.
  manifest += `file '${files[files.length - 1]}'\n`;
  totalFrames += ts.length;
}
const expected = SPANS.reduce((a, [, s, e]) => a + (e - s), 0);
if (Math.abs(total - expected) > 0.002) throw new Error(`manifest duration ${total} != expected ${expected}`);
if (Math.abs(expected - TIMELINE.total) > 0.005) throw new Error(`span total ${expected} != timeline ${TIMELINE.total}`);
const concatPath = path.join(asmDir, 'concat.txt');
fs.writeFileSync(concatPath, manifest, 'utf8');
const audioPath = path.join(BASE, 'video', 'audio', 'narration_full.wav');
if (!fs.existsSync(audioPath)) throw new Error(`missing narration: ${audioPath}`);
console.log(`Manifest: ${totalFrames} frames across ${SPANS.length} scenes, ${total.toFixed(3)}s; audio ${audioPath}`);

const args = [
  '-hide_banner', '-y', '-loglevel', 'warning', '-stats',
  '-f', 'concat', '-safe', '0', '-i', concatPath,
  '-i', audioPath,
  // JPEG frames decode as full-range BT.601; convert once to standard limited-range BT.709 yuv420p.
  '-filter_complex', '[0:v]fps=30,scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p[v]',
  '-map', '[v]', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-level', '4.1',
  '-g', '60', '-keyint_min', '60', '-sc_threshold', '40',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '1',
  '-movflags', '+faststart', '-t', String(TIMELINE.total),
  '-metadata', 'title=Solus - Evidence, not assurances. (submission video)',
  '-metadata', 'comment=Live local Chrome capture of the Solus build; synthetic TTS narration; demo samples only; no benchmark images.',
  OUT,
];
console.log('Encoding:', OUT);
const proc = spawnSync(FFMPEG, args, { stdio: 'inherit' });
if (proc.error) { console.error('ffmpeg failed to start:', proc.error.message); process.exit(1); }
if (proc.status !== 0) { console.error('ffmpeg exited with', proc.status); process.exit(proc.status || 1); }
const st = fs.statSync(OUT);
console.log(`Done: ${OUT} (${(st.size / 1048576).toFixed(2)} MB)`);
