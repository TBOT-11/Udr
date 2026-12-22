// Rozha One (OFL) -> three.js typeface JSON
import opentype from 'opentype.js'; import fs from 'node:fs';
const b = fs.readFileSync('public/fonts/rozha.woff'); const f = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
const k = 1000 / f.unitsPerEm, r = (n) => Math.round(n * k), glyphs = {};
for (let i = 32; i < 127; i++) {const g = f.charToGlyph(String.fromCharCode(i)); const o = [];
  for (const c of g.path.commands) {if (c.type === 'Z') continue; const t = {M: 'm', L: 'l', Q: 'q', C: 'b'}[c.type]; o.push(t, r(c.x), r(c.y)); if (c.type === 'Q') o.push(r(c.x1), r(c.y1)); if (c.type === 'C') o.push(r(c.x1), r(c.y1), r(c.x2), r(c.y2));}
  glyphs[String.fromCharCode(i)] = {ha: r(g.advanceWidth), x_min: r(g.xMin || 0), x_max: r(g.xMax || 0), o: o.join(' ')};}
fs.writeFileSync('public/fonts/rozha.json', JSON.stringify({glyphs, familyName: 'Rozha One', ascender: r(f.ascender), descender: r(f.descender), underlinePosition: 0, underlineThickness: 0, boundingBox: {yMin: r(f.descender), yMax: r(f.ascender), xMin: 0, xMax: 1000}, resolution: 1000}));
