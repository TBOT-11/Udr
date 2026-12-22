import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve('.');
const args = process.argv.slice(2);
const still = args.includes('--still') ? Number(args[args.indexOf('--still') + 1]) : null;
const rangeArg = args.includes('--range') ? args[args.indexOf('--range') + 1].split('-').map(Number) : null;
const outFile = path.join(root, 'out', still !== null ? `still_${still}.png` : rangeArg ? 'tail.mp4' : 'video_silent.mp4');
fs.mkdirSync(path.join(root, 'out'), { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(root, 'src/Root.jsx'), publicDir: path.join(root, 'public') });
const browserExecutable = fs.existsSync('/opt/pw-browsers/chromium_headless_shell-1243') ? undefined : undefined;
const common = { serveUrl, chromiumOptions: { gl: 'angle', disableWebSecurity: false }, browserExecutable: process.env.CHROME_BIN || null };
const comp = await selectComposition({ ...common, id: 'PartyUdaipur' });
if (still !== null) {
  await renderStill({ ...common, composition: comp, frame: still, output: outFile });
} else {
  let last = 0;
  await renderMedia({ ...common, composition: comp, codec: 'h264', pixelFormat: 'yuv420p', crf: 14, x264Preset: 'medium',
    outputLocation: outFile, concurrency: 4, muted: true, ...(rangeArg ? { frameRange: rangeArg } : {}),
    onProgress: ({ progress }) => { const p = Math.floor(progress * 100); if (p !== last && p % 5 === 0) { console.log('progress', p + '%'); last = p; } } });
}
console.log('done', outFile);
