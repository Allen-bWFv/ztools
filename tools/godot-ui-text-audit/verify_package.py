"""Check the release archive against source and run its extracted tests."""
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile

from package import FILES, ROOT

if len(sys.argv) != 2:
    raise SystemExit("Usage: python verify_package.py PACKAGE.zip")
with ZipFile(sys.argv[1]) as archive:
    expected = ["godot-ui-text-audit/" + name for name in FILES]
    if sorted(archive.namelist()) != sorted(expected):
        raise SystemExit("Unexpected archive entries")
    for name, entry in zip(FILES, expected):
        if archive.read(entry) != (ROOT / name).read_bytes():
            raise SystemExit("Archive content mismatch: " + name)
    with tempfile.TemporaryDirectory() as temp:
        archive.extractall(temp)
        subprocess.run([sys.executable, "-m", "unittest", "-v"],
                       cwd=Path(temp) / "godot-ui-text-audit", check=True)
print("Release archive verified")
