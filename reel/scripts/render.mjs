// node scripts/render.mjs base  <outDir> [from-to] [dpr]      every frame, antialiased
// node scripts/render.mjs blur  <outDir>                      extra shutter positions for the fast moments
// node scripts/render.mjs look  <outDir> 30,212,276 [dpr]     just these frames
import {bundle} from '@remotion/bundler';
import {openBrowser, renderFrames, selectComposition} from '@remotion/renderer';
import fs from 'node:fs'; import path from 'node:path';
const [mode, out, spec, dpr = '1'] = process.argv.slice(2);
const REEL = [[0, 6], [15, 21], [30, 36], [45, 51], [60, 66], [75, 82], [90, 128], [157, 174], [197, 220], [263, 279], [294, 309], [324, 339], [354, 360], [418, 433], [450, 461], [471, 494], [502, 524], [561, 569]];
const SHIL = [[57, 112], [120, 128], [143, 157], [172, 182], [184, 206], [221, 233], [251, 263], [281, 294], [330, 352], [356, 368], [386, 398], [401, 413], [435, 450], [512, 569]];
const BHAI = [[187, 211], [261, 266], [297, 302], [357, 372], [396, 407], [432, 443], [459, 470], [486, 497], [522, 532], [567, 572], [594, 606], [631, 655]];
export const FAST = {Shilpgram: SHIL, Bhairavi: BHAI}[process.env.COMP] ?? REEL;
const SUBS = [0.125, 0.25, 0.375, 0.5];
let times = null, range = [0, process.env.COMP === 'Bhairavi' ? 719 : 569];
if (mode === 'base' && spec) range = spec.split('-').map(Number);
if (mode === 'look') times = spec.split(',').map(Number);
if (mode === 'blur') times = FAST.flatMap(([a, b]) => Array.from({length: b - a + 1}, (_, i) => a + i)).flatMap((f) => SUBS.map((s) => f + s));
if (times && process.env.FROM) times = times.filter((t) => t >= Number(process.env.FROM));  // resume
if (times && process.env.PART) {const [i, n] = process.env.PART.split('/').map(Number); times = times.slice(Math.floor(times.length * i / n), Math.floor(times.length * (i + 1) / n));}
if (times) range = [0, times.length - 1];
fs.mkdirSync(out, {recursive: true});
const serveUrl = process.env.BUNDLE && fs.existsSync(process.env.BUNDLE) ? process.env.BUNDLE : await bundle({entryPoint: path.resolve('src/index.ts'), outDir: process.env.BUNDLE});
const browserExecutable = process.env.CHROME, chromiumOptions = {gl: 'swangle'}, inputProps = {times, dpr: Number(dpr)};
const puppeteerInstance = await openBrowser('chrome', {browserExecutable, chromiumOptions});
const composition = await selectComposition({serveUrl, id: process.env.COMP ?? 'Reel', puppeteerInstance, inputProps, chromiumOptions, browserExecutable});
const t0 = Date.now(); const name = (t) => `f${t.toFixed(3).padStart(7, '0')}.jpeg`;
await renderFrames({serveUrl, composition, inputProps, puppeteerInstance, chromiumOptions, browserExecutable, outputDir: null, frameRange: range, concurrency: Number(process.env.CONC ?? 2), imageFormat: 'jpeg', jpegQuality: 96, scale: Number(process.env.SCALE ?? 1), muted: true,
  timeoutInMilliseconds: 110000, onStart: () => {}, onFrameUpdate: () => {}, logLevel: 'error', onBrowserLog: () => {}, onFrameBuffer: (buf, f) => fs.writeFileSync(path.join(out, name(times ? times[f] : f)), buf)});
await puppeteerInstance.close({silent: true}).catch(() => {});
console.log(range[1] - range[0] + 1, 'frames', ((Date.now() - t0) / 1000).toFixed(1) + 's');
