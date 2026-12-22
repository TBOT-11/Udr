// Fonts are vendored in public/fonts (Google Fonts, OFL) so rendering needs no network.
import { staticFile, continueRender, delayRender } from 'remotion';
const handle = delayRender('fonts');
(async () => {
  try {
    const base = staticFile('fonts/');
    const css = (await (await fetch(staticFile('fonts/fonts.css'))).text()).replace(/url\(fonts\//g, 'url(' + base);
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    await Promise.all([
      document.fonts.load('900 100px "Big Shoulders Display"'), document.fonts.load('800 100px "Big Shoulders Display"'),
      document.fonts.load('600 40px "Instrument Sans"'), document.fonts.load('700 40px "Instrument Sans"'),
      document.fonts.load('400 100px "Rozha One"', 'उदयपुर'),
    ]);
  } finally { continueRender(handle); }
})();
export const F = {
  big: '"Big Shoulders Display", sans-serif',
  ui: '"Instrument Sans", sans-serif',
  hindi: '"Rozha One", serif',
};
