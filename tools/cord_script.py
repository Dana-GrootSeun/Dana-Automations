"""Turn the hire page's cord words into Lobster outlines the cord mouse can trace.

Reads the data-cord phrases from hire/index.html, sets each one in assets/fonts/lobster.woff2
(shaped with HarfBuzz, so Lobster's joins and ligatures come out as in the browser) and writes
hire/cord-script.js. Run it again after changing a data-cord phrase:

    pip install fonttools brotli uharfbuzz
    python tools/cord_script.py

Output, per phrase, in font units with y pointing down and the baseline at 0:
  w        advance width of the phrase
  glyphs   one list per glyph of its contours, each [x, y, x, y, ...] and closed (last point = first)
Contours are ordered and rotated so each one starts near where the last one ended.
"""
import io
import json
import math
import re
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "assets" / "fonts" / "lobster.woff2"
PAGE = ROOT / "hire" / "index.html"
OUT = ROOT / "hire" / "cord-script.js"
STEP = 0.012  # max distance between points on a curve, in em
KEEP = 0.0025  # points closer than this (in em) to the line through their neighbours are dropped


class FlatPen(BasePen):
    """Collects each contour as a list of points, curves cut into short straight pieces."""

    def __init__(self, glyphset, step):
        super().__init__(glyphset)
        self.step, self.contours, self.cur = step, [], None

    def _moveTo(self, p):
        self.cur = [p]

    def _lineTo(self, p):
        a = self.cur[-1]
        self._pieces(lambda t: (a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t), math.dist(a, p))

    def _qCurveToOne(self, b, c):
        a = self.cur[-1]
        size = math.dist(a, b) + math.dist(b, c)
        self._pieces(lambda t: tuple((1 - t) ** 2 * a[k] + 2 * (1 - t) * t * b[k] + t * t * c[k] for k in (0, 1)), size)

    def _curveToOne(self, b, c, d):
        a = self.cur[-1]
        size = math.dist(a, b) + math.dist(b, c) + math.dist(c, d)
        self._pieces(lambda t: tuple((1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k] for k in (0, 1)), size)

    def _pieces(self, at, size):
        n = max(1, math.ceil(size / self.step))
        self.cur += [at(i / n) for i in range(1, n + 1)]

    def _closePath(self):
        if len(self.cur) > 2:
            if math.dist(self.cur[0], self.cur[-1]) < 1e-6:
                self.cur.pop()
            self.contours.append(self.cur)
        self.cur = None

    _endPath = _closePath


def simplify(pts, tol):
    """Ramer-Douglas-Peucker: keep only the points the outline's shape needs."""
    if len(pts) < 3:
        return pts
    a, b = pts[0], pts[-1]
    length = math.dist(a, b) or 1e-9
    far, at = 0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        d = abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length
        if d > far:
            far, at = d, i
    if far <= tol:
        return [a, b]
    return simplify(pts[: at + 1], tol)[:-1] + simplify(pts[at:], tol)


def area(pts):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))) / 2


def phrase(text, font, blob):
    hbfont = hb.Font(hb.Face(blob))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hbfont, buf)
    glyphset = font.getGlyphSet()
    order = font.getGlyphOrder()
    x, glyphs, prev = 0, [], None
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        dx, dy = x + pos.x_offset, pos.y_offset
        x += pos.x_advance
        # y down: a font point (x, y) lands at (x + dx, -(y + dy))
        flip = (1, 0, 0, -1, dx, -dy)
        flat = FlatPen(glyphset, STEP * font["head"].unitsPerEm)
        glyphset[name].draw(TransformPen(flat, flip))
        if not flat.contours:
            continue   # a space
        out = []
        for c in sorted(flat.contours, key=area, reverse=True):   # outside first, then the holes
            # start each contour at the point nearest the end of the last one (the leftmost, for the first)
            key = (lambda j: c[j][0]) if prev is None else (lambda j: math.dist(c[j], prev))
            i = min(range(len(c)), key=key)
            half = len(c) // 2   # simplify in two halves, so the closing point stays put
            c = c[i:] + c[:i] + [c[i]]
            c = simplify(c[: half + 1], KEEP * font["head"].unitsPerEm)[:-1] + simplify(c[half:], KEEP * font["head"].unitsPerEm)
            prev = c[-1]
            out.append([round(v) for p in c for v in p])
        glyphs.append(out)
    return {"upm": font["head"].unitsPerEm, "w": x, "glyphs": glyphs}


def main():
    font = TTFont(FONT)
    font.flavor = None
    raw = io.BytesIO()
    font.save(raw)
    blob = raw.getvalue()
    font = TTFont(io.BytesIO(blob))
    words = re.findall(r'data-cord="([^"]+)"', PAGE.read_text(encoding="utf-8"))
    if not words:
        raise SystemExit(f"No data-cord phrases found in {PAGE}")
    data = {w: phrase(w, font, blob) for w in words}
    OUT.write_text(
        "// Made by tools/cord_script.py from assets/fonts/lobster.woff2. Don't edit by hand: change the\n"
        "// data-cord phrases in hire/index.html and run the script again.\n"
        f"window.cordScript = {json.dumps(data, separators=(',', ':'))};\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"Wrote {OUT.name}: {', '.join(words)} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
