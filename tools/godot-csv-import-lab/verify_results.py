"""Verify the observed resource values for the pinned Godot 4.6.3 lab."""
import json
from pathlib import Path
import sys

report = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
assert report["engine"].startswith("4.6.3.stable."), report["engine"]
expected = {
    "clean": ("Start", False),
    "notes_empty": ("", False),
    "notes_filled": ("Start", True),
    "comment_empty": ("Start", False),
    "comment_filled": ("Start", False),
}
assert set(report["variants"]) == set(expected)
for name, (english, extra_notes) in expected.items():
    result = report["variants"][name]
    assert result["import_exit"] == result["run_exit"] == 0, name
    assert result["translations"]["en"]["message"] == english, name
    assert result["translations"]["de"]["message"] == "Starten", name
    assert ("strings.notes.translation" in result["generated"]) == extra_notes, name
assert report["variants"]["notes_empty"]["import_error_count"] >= 1
print("Godot CSV import lab: 5 cases verified")
