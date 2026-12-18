"""Build a deterministic, minimal Godot addon ZIP."""
from argparse import ArgumentParser
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import hashlib

ROOT = Path(__file__).resolve().parents[2]
ADDON = ROOT / "addons/easyfunny_localization_qa"
FILES = ("LICENSE", "README.md", "README.zh-CN.md", "checker.gd", "plugin.cfg", "plugin.gd",
         "icon.png", "examples/.gdignore", "examples/current.csv", "examples/previous.csv")


def package(destination: Path) -> str:
    with ZipFile(destination, "x", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(FILES):
            path = ADDON / name
            if not path.is_file() or path.is_symlink():
                raise ValueError("Missing or unexpected addon file: " + name)
            info = ZipInfo("addons/easyfunny_localization_qa/" + name, date_time=(2026, 12, 18, 0, 0, 0))
            info.compress_type = ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            data = path.read_bytes()
            if path.suffix != ".png":
                data = data.decode("utf-8").replace("\r\n", "\n").replace("\r", "\n").encode("utf-8")
            archive.writestr(info, data, compresslevel=9)
    return hashlib.sha256(destination.read_bytes()).hexdigest()


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("destination", type=Path)
    print(package(parser.parse_args().destination))
