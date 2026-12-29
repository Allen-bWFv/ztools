"""Generate and inspect five isolated Godot CSV import examples."""
from argparse import ArgumentParser
from pathlib import Path
import json
import subprocess

CHECK = """extends SceneTree
func _initialize():
    var result = {}
    for lang in ["en", "de", "notes", "_notes"]:
        var path = "res://strings." + lang + ".translation"
        if ResourceLoader.exists(path):
            var tr_resource = load(path)
            result[lang] = {"locale": str(tr_resource.get_locale()), "message": str(tr_resource.get_message("MENU_START"))}
    print("LAB_RESULT=" + JSON.stringify(result))
    quit()
"""

VARIANTS = {
    "clean": "keys,en,de\nMENU_START,Start,Starten\n",
    "notes_empty": "keys,en,de,notes\nMENU_START,Start,Starten,\n",
    "notes_filled": "keys,en,de,notes\nMENU_START,Start,Starten,Menu label\n",
    "comment_empty": "keys,en,de,_notes\nMENU_START,Start,Starten,\n",
    "comment_filled": "keys,en,de,_notes\nMENU_START,Start,Starten,Menu label\n",
}


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--godot", required=True, help="Path to the Godot executable")
    parser.add_argument("--output", required=True, type=Path, help="New directory for the generated projects")
    args = parser.parse_args()
    root = args.output.resolve()
    root.mkdir(parents=True, exist_ok=False)
    version = subprocess.check_output([args.godot, "--version"], text=True).strip()
    results = {}
    for name, csv in VARIANTS.items():
        project = root / name
        project.mkdir()
        (project / "project.godot").write_text(
            '[application]\nconfig/name="CSV import lab"\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n',
            encoding="utf-8",
        )
        (project / "strings.csv").write_text(csv, encoding="utf-8")
        (project / "check.gd").write_text(CHECK, encoding="utf-8")
        imported = subprocess.run([args.godot, "--headless", "--editor", "--path", str(project), "--import"],
                                  capture_output=True, text=True, timeout=90)
        run = subprocess.run([args.godot, "--headless", "--path", str(project), "--script", "res://check.gd"],
                             capture_output=True, text=True, timeout=45)
        lines = [line.removeprefix("LAB_RESULT=") for line in run.stdout.splitlines() if line.startswith("LAB_RESULT=")]
        results[name] = {
            "import_exit": imported.returncode,
            "run_exit": run.returncode,
            "translations": json.loads(lines[0]) if lines else None,
            "generated": sorted(file.name for file in project.glob("*.translation")),
            "import_error_count": sum("ERROR:" in line for line in (imported.stdout + imported.stderr).splitlines()),
        }
        (project / "import-output.txt").write_text(imported.stdout + imported.stderr, encoding="utf-8")
    report = {"engine": version, "variants": results}
    (root / "results.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
