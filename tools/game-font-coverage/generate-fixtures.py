"""Build tiny original mapping fixtures. Requires fontTools for development only."""
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parent


def glyph(box=False):
    pen = TTGlyphPen(None)
    if box:
        pen.moveTo((90, 0))
        pen.lineTo((510, 0))
        pen.lineTo((510, 650))
        pen.lineTo((90, 650))
        pen.closePath()
        pen.moveTo((150, 60))
        pen.lineTo((150, 590))
        pen.lineTo((450, 590))
        pen.lineTo((450, 60))
        pen.closePath()
    return pen.glyph()


def make(name, codepoints):
    mapping = {cp: "uni%06X" % cp for cp in sorted(codepoints)}
    order = [".notdef", *mapping.values()]
    builder = FontBuilder(1000, isTTF=True)
    builder.setupGlyphOrder(order)
    builder.setupCharacterMap(mapping)
    builder.setupGlyf({name: glyph(True) for name in order})
    builder.setupHorizontalMetrics({name: (600, 90) for name in order})
    builder.setupHorizontalHeader(ascent=800, descent=-200)
    builder.setupNameTable({"familyName": name, "styleName": "Regular",
                            "uniqueFontIdentifier": name, "fullName": name,
                            "psName": name, "version": "Version 1.0"})
    builder.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
    builder.setupPost()
    builder.setupMaxp()
    builder.save(ROOT / (name + ".ttf"))


if __name__ == "__main__":
    make("ExampleLatin", range(0x21, 0x7f))
    make("ExampleFallback", [ord(c) for c in "éñ遊設中"] + [0x1f680])
