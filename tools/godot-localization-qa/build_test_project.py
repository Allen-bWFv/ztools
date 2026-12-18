"""Build an isolated Godot test project without modifying the source addon."""
from pathlib import Path
import argparse
import shutil
from zipfile import ZipFile

parser = argparse.ArgumentParser()
parser.add_argument("destination", type=Path)
parser.add_argument("--archive", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[2]
destination = args.destination.resolve()
if destination.exists():
    raise SystemExit("Destination must not already exist.")
destination.mkdir(parents=True)
addon = root / "addons/easyfunny_localization_qa"
if args.archive:
    with ZipFile(args.archive) as archive:
        for item in archive.infolist():
            name = Path(item.filename)
            if not item.filename.startswith("addons/easyfunny_localization_qa/") or ".." in name.parts or name.is_absolute():
                raise ValueError("Unexpected archive path: " + item.filename)
            target = destination / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.read(item))
else:
    shutil.copytree(addon, destination / "addons/easyfunny_localization_qa")
shutil.copy2(Path(__file__).with_name("test_checker.gd"), destination / "test_checker.gd")
ui_test = destination / "addons/qa_ui_test"
ui_test.mkdir()
shutil.copy2(Path(__file__).with_name("ui_test_plugin.gd"), ui_test / "plugin.gd")
(ui_test / "plugin.cfg").write_text(
    '[plugin]\nname="QA UI Test"\ndescription="Test harness"\nauthor="EasyFunny"\n'
    'version="1.0"\nscript="plugin.gd"\n', encoding="utf-8",
)
(destination / "project.godot").write_text(
    'config_version=5\n\n[application]\nconfig/name="EasyFunny QA Tests"\n'
    '\n[editor_plugins]\nenabled=PackedStringArray("res://addons/easyfunny_localization_qa/plugin.cfg", "res://addons/qa_ui_test/plugin.cfg")\n',
    encoding="utf-8",
)
print(destination)
