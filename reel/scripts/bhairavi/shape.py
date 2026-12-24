"""Shape Devanagari properly (HarfBuzz) and write the outlines three.js needs: src/bh/deva.json"""
import uharfbuzz as hb, json, io; from fontTools.ttLib import TTFont; from fontTools.pens.recordingPen import DecomposingRecordingPen
F = 'node_modules/@fontsource/rozha-one/files/rozha-one-devanagari-400-normal.woff'; T = TTFont(F); T.flavor = None; b = io.BytesIO(); T.save(b); f = hb.Font(hb.Face(b.getvalue())); gs = T.getGlyphSet(); up = T['head'].unitsPerEm; out = {}
for k, s in {'title': 'भैरवी', 'mantra': 'ॐ भैरव्यै नमः'}.items():
    x = 0; cm = []
    B = hb.Buffer(); B.add_str(s); B.guess_segment_properties(); hb.shape(f, B, {})
    for i, p in zip(B.glyph_infos, B.glyph_positions):
        n = T.getGlyphName(i.codepoint); assert n != '.notdef' or s[i.cluster] == ' ', (s, i.cluster); q = DecomposingRecordingPen(gs)
        if n != '.notdef': gs[n].draw(q)
        for op, a in q.value:
            P = [((X + x + p.x_offset) / up, (Y + p.y_offset) / up) for X, Y in [z for z in a if z]]
            if op == 'qCurveTo':  # expand implied on-curve points
                for j in range(len(P) - 1): e = P[j + 1] if j == len(P) - 2 else ((P[j][0] + P[j + 1][0]) / 2, (P[j][1] + P[j + 1][1]) / 2); cm.append(['Q', *P[j], *e])
            elif op == 'curveTo': cm.append(['C', *P[0], *P[1], *P[2]])
            else: cm.append([{'moveTo': 'M', 'lineTo': 'L', 'closePath': 'Z', 'endPath': 'Z'}[op], *(P[0] if P else [])])
        x += p.x_advance
    out[k] = {'w': x / up, 'c': [[c[0], *[round(v, 4) for v in c[1:]]] for c in cm]}; print(k, x / up, len(cm))
json.dump(out, open('src/bh/deva.json', 'w'), separators=(',', ':'))
