"""Create a deterministic, standalone ZIP for the Godot UI text audit."""
from pathlib import Path
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
FILES = (
    "LICENSE", "README.md", "README.zh-CN.md", "audit.py", "test_audit.py",
    "fixtures/demo/project.godot", "fixtures/demo/menu.gd", "fixtures/demo/menu.tscn",
)


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python package.py NEW_OUTPUT.zip")
    with ZipFile(sys.argv[1], "x", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name in FILES:
            path = ROOT / name
            if path.is_symlink() or not path.is_file() or ROOT not in path.resolve().parents:
                raise ValueError(f"Invalid package file: {name}")
            info = ZipInfo("godot-ui-text-audit/" + name, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, path.read_bytes(), compresslevel=9)


if __name__ == "__main__":
    main()
