// 120 BPM at 30 fps: one beat is exactly 15 frames, so every cut can sit on a beat.
export const BEAT = 15;
export const DURATION = 570;
export const T = {
  chat: 0, good: 75, drop: 90, dunk: 113,
  italy: 120, spain: 165, udaipur: 210,
  six: 270, nine: 300, eleven: 330,
  wait: 360, midnight: 420, year: 450,
  back: 480, end: 570,
};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const expoOut = (x: number) => (x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.pow(2, -10 * x));
export const cubicIn = (x: number) => x * x * x;
export const cubicOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const inOut = (x: number) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
/** damped spring 0 -> 1, t in frames */
export const spring = (t: number, freq = 0.32, damp = 0.17) =>
  t <= 0 ? 0 : 1 - Math.exp(-damp * t) * (Math.cos(freq * t) + (damp / freq) * Math.sin(freq * t));
export const hit = (t: number, at: number, decay = 0.22) => (t < at ? 0 : Math.exp(-(t - at) * decay));
export const rnd = (i: number) => {const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s);};
