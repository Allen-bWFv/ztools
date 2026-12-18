"""Compare the browser parser with fontTools on explicitly supplied local fonts."""
from pathlib import Path
import json
import subprocess
import sys
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent
NODE = """
const fs = require('node:fs'), C = require('./coverage.js');
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const font = C.parseFont(fs.readFileSync(input.path));
const expected = new Map(input.mapping);
let mismatches = 0;
const check = cp => {
  const actual = font.lookup(cp), wanted = expected.get(cp) || 0;
  if (actual !== wanted && mismatches++ < 8) console.error(cp, actual, wanted);
};
for (let cp = 0; cp <= 0xffff; cp++) check(cp);
for (const cp of expected.keys()) if (cp > 0xffff) check(cp);
console.log(JSON.stringify({format:font.format, mappings:expected.size, mismatches}));
if (mismatches) process.exitCode = 1;
"""

if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit("Pass one or more local TTF/OTF paths.")
    for name in sys.argv[1:]:
        path = Path(name).resolve()
        with TTFont(path, lazy=True) as font:
            mapping = [(cp, font.getGlyphID(glyph)) for cp, glyph in (font.getBestCmap() or {}).items()]
        result = subprocess.run(["node", "-e", NODE], cwd=ROOT, input=json.dumps(
            {"path": str(path), "mapping": mapping}), text=True, capture_output=True)
        print(path.name, result.stdout.strip(), result.stderr.strip())
        if result.returncode:
            raise SystemExit(result.returncode)
