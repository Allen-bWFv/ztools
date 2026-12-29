"""Check the pinned Godot 4.6.3 plural and context observations."""
import json
from pathlib import Path
import sys

report = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
assert report["engine"].startswith("4.6.3.stable."), report["engine"]
variants = report["variants"]
assert set(variants) == {"separate_keys", "plural_column", "explicit_rules", "contexts"}
for name, result in variants.items():
    assert result["import_exit"] == result["run_exit"] == result["import_errors"] == 0, name
assert set(variants["separate_keys"]["result"]["en"]["forms"].values()) == {"ticket"}
expected = {
    "en": {"0":"tickets","1":"ticket","2":"tickets","5":"tickets","12":"tickets","22":"tickets"},
    "pl": {"0":"biletów","1":"bilet","2":"bilety","5":"biletów","12":"biletów","22":"bilety"},
}
for name in ("plural_column", "explicit_rules"):
    for lang, forms in expected.items():
        assert variants[name]["result"][lang]["forms"] == forms, (name, lang)
assert variants["contexts"]["result"]["pl"]["door"] == "Otwórz"
assert variants["contexts"]["result"]["pl"]["status"] == "Otwarty"
print("Godot CSV plural and context lab: 4 cases verified")
