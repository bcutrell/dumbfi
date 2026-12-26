"""Draws DumbPix, the site's pixel font, and writes site/assets/dumbpix.ttf.

Standard library only. Run from the repository root: python3 scripts/build_font.py
Each glyph is rows of '#' and '.', top row at cap height, split by '/'.
Rows past the seventh hang below the baseline. Font sizes that are a multiple
of 10px land exactly on the pixel grid.
"""

import struct
from pathlib import Path

PX = 100  # font units per pixel
EM = 1000
ASCENT, DESCENT = 800, 200

GLYPHS = {
    " ": "...",
    "A": ".###./#...#/#...#/#####/#...#/#...#/#...#",
    "B": "####./#...#/#...#/####./#...#/#...#/####.",
    "C": ".###./#...#/#..../#..../#..../#...#/.###.",
    "D": "####./#...#/#...#/#...#/#...#/#...#/####.",
    "E": "#####/#..../#..../####./#..../#..../#####",
    "F": "#####/#..../#..../####./#..../#..../#....",
    "G": ".###./#...#/#..../#.###/#...#/#...#/.###.",
    "H": "#...#/#...#/#...#/#####/#...#/#...#/#...#",
    "I": "###/.#./.#./.#./.#./.#./###",
    "J": "..###/...#./...#./...#./...#./#..#./.##..",
    "K": "#...#/#..#./#.#../##.../#.#../#..#./#...#",
    "L": "#..../#..../#..../#..../#..../#..../#####",
    "M": "#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#",
    "N": "#...#/##..#/#.#.#/#.#.#/#..##/#...#/#...#",
    "O": ".###./#...#/#...#/#...#/#...#/#...#/.###.",
    "P": "####./#...#/#...#/####./#..../#..../#....",
    "Q": ".###./#...#/#...#/#...#/#.#.#/#..#./.##.#",
    "R": "####./#...#/#...#/####./#.#../#..#./#...#",
    "S": ".####/#..../#..../.###./....#/....#/####.",
    "T": "#####/..#../..#../..#../..#../..#../..#..",
    "U": "#...#/#...#/#...#/#...#/#...#/#...#/.###.",
    "V": "#...#/#...#/#...#/#...#/#...#/.#.#./..#..",
    "W": "#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#",
    "X": "#...#/#...#/.#.#./..#../.#.#./#...#/#...#",
    "Y": "#...#/#...#/.#.#./..#../..#../..#../..#..",
    "Z": "#####/....#/...#./..#../.#.../#..../#####",
    "a": "...../...../.###./....#/.####/#...#/.####",
    "b": "#..../#..../####./#...#/#...#/#...#/####.",
    "c": "..../..../.###/#.../#.../#.../.###",
    "d": "....#/....#/.####/#...#/#...#/#...#/.####",
    "e": "...../...../.###./#...#/#####/#..../.####",
    "f": "..##/.#../####/.#../.#../.#../.#..",
    "g": "...../...../.####/#...#/#...#/#...#/.####/....#/.###.",
    "h": "#..../#..../####./#...#/#...#/#...#/#...#",
    "i": "#/./#/#/#/#/#",
    "j": "..#/.../..#/..#/..#/..#/..#/..#/##.",
    "k": "#.../#.../#..#/#.#./##../#.#./#..#",
    "l": "#./#./#./#./#./#./.#",
    "m": "...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#",
    "n": "...../...../####./#...#/#...#/#...#/#...#",
    "o": "...../...../.###./#...#/#...#/#...#/.###.",
    "p": "...../...../####./#...#/#...#/#...#/####./#..../#....",
    "q": "...../...../.####/#...#/#...#/#...#/.####/....#/....#",
    "r": "..../..../#.##/##../#.../#.../#...",
    "s": "..../..../.###/#.../.##./...#/###.",
    "t": ".#../.#../####/.#../.#../.#../..##",
    "u": "...../...../#...#/#...#/#...#/#...#/.####",
    "v": "...../...../#...#/#...#/#...#/.#.#./..#..",
    "w": "...../...../#...#/#.#.#/#.#.#/#.#.#/.#.#.",
    "x": "...../...../#...#/.#.#./..#../.#.#./#...#",
    "y": "...../...../#...#/#...#/#...#/#...#/.####/....#/.###.",
    "z": "..../..../####/...#/.##./#.../####",
    "0": ".###./#...#/#..##/#.#.#/##..#/#...#/.###.",
    "1": ".#./##./.#./.#./.#./.#./###",
    "2": ".###./#...#/....#/..##./.#.../#..../#####",
    "3": "####./....#/....#/.###./....#/....#/####.",
    "4": "...#./..##./.#.#./#..#./#####/...#./...#.",
    "5": "#####/#..../####./....#/....#/#...#/.###.",
    "6": ".###./#..../#..../####./#...#/#...#/.###.",
    "7": "#####/....#/...#./..#../.#.../.#.../.#...",
    "8": ".###./#...#/#...#/.###./#...#/#...#/.###.",
    "9": ".###./#...#/#...#/.####/....#/....#/.###.",
    ".": "./././././#/#",
    ",": "../../../../../.#/.#/#.",
    ":": "././#/#/./#/#",
    ";": "../../.#/.#/../.#/.#/#.",
    "!": "#/#/#/#/#/./#",
    "?": ".###./#...#/....#/..##./..#../...../..#..",
    "'": "#/#/./././././",
    '"': "#.#/#.#/.../.../.../.../...",
    "-": ".../.../.../###/.../.../...",
    "+": "...../..#../..#../#####/..#../..#../.....",
    "=": "..../..../####/..../####/..../....",
    "/": "....#/....#/...#./..#../.#.../#..../#....",
    "\\": "#..../#..../.#.../..#../...#./....#/....#",
    "(": ".#/#./#./#./#./#./.#",
    ")": "#./.#/.#/.#/.#/.#/#.",
    "[": "##/#./#./#./#./#./##",
    "]": "##/.#/.#/.#/.#/.#/##",
    "%": "##..#/##..#/...#./..#../.#.../#..##/#..##",
    "$": "..#../.####/#.#../.###./..#.#/####./..#..",
    "&": ".##../#..#./#..#./.##../#..##/#..#./.##.#",
    "#": ".#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.",
    "*": "...../#.#.#/.###./#####/.###./#.#.#/.....",
    "@": ".###./#...#/#.###/#.#.#/#.###/#..../.###.",
    "<": "..../...#/..#./.#../..#./...#/....",
    ">": "..../#.../.#../..#./.#../#.../....",
    "_": "...../...../...../...../...../...../...../#####",
    "|": "#/#/#/#/#/#/#",
    "\u00d7": "...../#...#/.#.#./..#../.#.#./#...#/.....",
    "\u2013": "..../..../..../####/..../..../....",
    "\u2019": "#/#/./././././",
    "\u00b7": "././././#/././",
    "\u2212": "..../..../..../####/..../..../....",
    "\u2192": "...../..#../...#./#####/...#./..#../.....",
    "\u2190": "...../..#../.#.../#####/.#.../..#../.....",
    "\u25b2": "...../...../..#../..#../.###./.###./#####",
    "\u25bc": "...../...../#####/.###./.###./..#../..#..",
}
NOTDEF = "#####/#...#/#...#/#...#/#...#/#...#/#####"


def contours(art):
    """Clockwise rectangles for every horizontal and vertical run.

    Runs overlap on purpose: that hides hairline seams between pixels.
    """
    rows = art.split("/")
    width = max(len(r) for r in rows)
    on = {(x, y) for y, r in enumerate(rows) for x, c in enumerate(r) if c == "#"}
    rects = []
    for x, y in sorted(on):
        if (x - 1, y) not in on:
            x2 = x
            while (x2, y) in on:
                x2 += 1
            rects.append((x, y, x2, y + 1))
        if (x, y - 1) not in on and (x, y + 1) in on:
            y2 = y
            while (x, y2) in on:
                y2 += 1
            rects.append((x, y, x + 1, y2))
    shapes = []
    for x1, y1, x2, y2 in rects:
        left, right = x1 * PX, x2 * PX
        top, bottom = (7 - y1) * PX, (7 - y2) * PX
        shapes.append([(left, bottom), (left, top), (right, top), (right, bottom)])
    return shapes, width


def glyf(shapes):
    if not shapes:
        return b"", (0, 0, 0, 0)
    points = [p for s in shapes for p in s]
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    box = (min(xs), min(ys), max(xs), max(ys))
    out = struct.pack(">hhhhh", len(shapes), *box)
    out += b"".join(struct.pack(">H", 4 * i + 3) for i in range(len(shapes)))
    out += struct.pack(">H", 0) + b"\x01" * len(points)
    for axis in (0, 1):
        previous = 0
        for p in points:
            out += struct.pack(">h", p[axis] - previous)
            previous = p[axis]
    return out + b"\0" * (-len(out) % 4), box


def checksum(data):
    data += b"\0" * (-len(data) % 4)
    return sum(struct.unpack(f">{len(data) // 4}I", data)) & 0xFFFFFFFF


def build():
    chars = sorted(GLYPHS)
    body, loca, metrics, boxes = b"", [0], [], []
    most_contours = 0
    for art in [NOTDEF] + [GLYPHS[c] for c in chars]:
        shapes, width = contours(art)
        data, box = glyf(shapes)
        body += data
        loca.append(len(body))
        metrics.append(((width + 1) * PX, box[0]))
        boxes.append(box)
        most_contours = max(most_contours, len(shapes))
    count = len(metrics)
    x_min, y_min = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x_max, y_max = max(b[2] for b in boxes), max(b[3] for b in boxes)
    widest = max(m[0] for m in metrics)

    codes = [ord(c) for c in chars] + [0xFFFF]
    deltas = [(i + 1 - c) & 0xFFFF for i, c in enumerate(codes[:-1])] + [1]
    n = len(codes)
    power = 1
    while power * 2 <= n:
        power *= 2
    fmt4 = struct.pack(">HHHH", n * 2, power * 2, power.bit_length() - 1, (n - power) * 2)
    fmt4 += struct.pack(f">{n}H", *codes) + b"\0\0" + struct.pack(f">{n}H", *codes)
    fmt4 += struct.pack(f">{n}H", *deltas) + b"\0\0" * n
    cmap = struct.pack(">HHHHI", 0, 1, 3, 1, 12) + struct.pack(">HHH", 4, len(fmt4) + 6, 0) + fmt4

    names, strings = b"", b""
    labels = {1: "DumbPix", 2: "Regular", 3: "DumbPix 1", 4: "DumbPix", 5: "Version 1.0", 6: "DumbPix"}
    for name_id, text in labels.items():
        raw = text.encode("utf-16-be")
        names += struct.pack(">6H", 3, 1, 0x409, name_id, len(raw), len(strings))
        strings += raw

    os2 = struct.pack(">HhHHH", 4, 500, 400, 5, 0)
    os2 += struct.pack(">10h", 500, 500, 0, 100, 500, 500, 0, 300, 50, 300) + struct.pack(">h", 0)
    os2 += b"\0" * 10 + struct.pack(">4I", 1, 0, 0, 0) + b"DUMB"
    os2 += struct.pack(">HHH", 0x40, 32, 0xFFFF)
    os2 += struct.pack(">hhhHH", ASCENT, -DESCENT, 0, ASCENT, DESCENT)
    os2 += struct.pack(">II", 1, 0) + struct.pack(">hhHHH", 500, 700, 0, 32, 1)

    tables = {
        b"OS/2": os2,
        b"cmap": cmap,
        b"glyf": body,
        b"head": struct.pack(
            ">IIIIHHQQhhhhHHhhh",
            0x10000, 0x10000, 0, 0x5F0F3CF5, 3, EM, 0, 0,
            x_min, y_min, x_max, y_max, 0, 10, 2, 1, 0,
        ),
        b"hhea": struct.pack(
            ">IhhhHhhhhhh8xhH", 0x10000, ASCENT, -DESCENT, 0, widest, 0, 0, x_max, 1, 0, 0, 0, count
        ),
        b"hmtx": b"".join(struct.pack(">Hh", *m) for m in metrics),
        b"loca": struct.pack(f">{count + 1}I", *loca),
        b"maxp": struct.pack(
            ">IHHHHHHHHHHHHHH", 0x10000, count, most_contours * 4, most_contours, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0
        ),
        b"name": struct.pack(">HHH", 0, len(labels), 6 + 12 * len(labels)) + names + strings,
        b"post": struct.pack(">IIhhIIIII", 0x30000, 0, -100, 100, 0, 0, 0, 0, 0),
    }
    count_t = len(tables)
    header = struct.pack(">IHHHH", 0x10000, count_t, 128, 3, count_t * 16 - 128)
    offset = 12 + 16 * count_t
    directory, blob, head_at = b"", b"", 0
    for tag, data in sorted(tables.items()):
        if tag == b"head":
            head_at = offset + len(blob)
        directory += tag + struct.pack(">III", checksum(data), offset + len(blob), len(data))
        blob += data + b"\0" * (-len(data) % 4)
    font = bytearray(header + directory + blob)
    struct.pack_into(">I", font, head_at + 8, (0xB1B0AFBA - checksum(bytes(font))) & 0xFFFFFFFF)
    return bytes(font)


if __name__ == "__main__":
    out = Path(__file__).parents[1] / "site/assets/dumbpix.ttf"
    out.write_bytes(build())
    print(f"wrote {out} ({out.stat().st_size} bytes, {len(GLYPHS)} glyphs)")
