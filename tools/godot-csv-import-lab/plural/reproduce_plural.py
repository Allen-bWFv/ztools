"""Run isolated Godot CSV plural and context checks without network access."""
from argparse import ArgumentParser
from pathlib import Path
import json
import subprocess

PROJECT = '[application]\nconfig/name="Plural CSV lab"\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n'
CHECK = '''extends SceneTree
func _initialize():
    var result = {}
    for lang in ["en", "pl"]:
        var path = "res://strings." + lang + ".translation"
        if not ResourceLoader.exists(path):
            result[lang] = {"error": "missing resource"}
            continue
        TranslationServer.add_translation(load(path))
        TranslationServer.set_locale(lang)
        var forms = {}
        for n in [0, 1, 2, 5, 12, 22]:
            forms[str(n)] = str(tr_n("UI_TICKET", "UI_TICKETS", n))
        result[lang] = {"forms": forms, "door": str(tr("UI_OPEN", "door")), "status": str(tr("UI_OPEN", "status"))}
    print("LAB_RESULT=" + JSON.stringify(result))
    quit()
'''
VARIANTS = {
    "separate_keys": "keys,en,pl\nUI_TICKET,ticket,bilet\nUI_TICKETS,tickets,bilety\n",
    "plural_column": "keys,?plural,en,pl\nUI_TICKET,.,ticket,bilet\n,,tickets,bilety\n,,,biletów\n",
    "explicit_rules": "keys,?plural,en,pl\n?pluralrule,,nplurals=2; plural=(n != 1);,nplurals=3; plural=n==1 ? 0 : n%10>=2 && n%10<=4 && (n%100<10 || n%100>=20) ? 1 : 2;\nUI_TICKET,.,ticket,bilet\n,,tickets,bilety\n,,,biletów\n",
    "contexts": "keys,?context,en,pl\nUI_OPEN,door,Open,Otwórz\nUI_OPEN,status,Open,Otwarty\n",
}

def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--godot", required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    root = args.output.resolve()
    root.mkdir(parents=True, exist_ok=False)
    version = subprocess.check_output([args.godot, "--version"], text=True).strip()
    results = {}
    for name, csv in VARIANTS.items():
        p = root / name
        p.mkdir()
        (p / "project.godot").write_text(PROJECT, encoding="utf-8")
        (p / "strings.csv").write_text(csv, encoding="utf-8", newline="\n")
        (p / "check.gd").write_text(CHECK, encoding="utf-8")
        imp = subprocess.run([args.godot, "--headless", "--editor", "--path", str(p), "--import"], capture_output=True, text=True, timeout=90)
        run = subprocess.run([args.godot, "--headless", "--path", str(p), "--script", "res://check.gd"], capture_output=True, text=True, timeout=45)
        lines = [line.removeprefix("LAB_RESULT=") for line in run.stdout.splitlines() if line.startswith("LAB_RESULT=")]
        results[name] = {"import_exit": imp.returncode, "run_exit": run.returncode,
                         "result": json.loads(lines[0]) if lines else None,
                         "import_errors": sum("ERROR:" in line for line in (imp.stdout + imp.stderr).splitlines())}
        (p / "output.txt").write_text(imp.stdout + imp.stderr + "\n--- runtime ---\n" + run.stdout + run.stderr, encoding="utf-8")
    report = {"engine": version, "variants": results}
    (root / "results.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False))

if __name__ == "__main__":
    main()
