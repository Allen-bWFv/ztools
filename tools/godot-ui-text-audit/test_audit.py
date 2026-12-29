import csv
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from audit import csv_safe, decode_string, scan, scene_findings, script_findings


class AuditTests(unittest.TestCase):
    def test_script_only_standalone_member_literals(self):
        source = '''
# label.text = "ignored"
var example = 'label.text = "ignored"'
var docs = """label.text = "ignored"
label.text = "also ignored" """
label.text = "Hello \\"friend\\"" # trailing comment
button.tooltip_text = '你好'
label.text = tr("Already translated")
label.text = "Score %d" % score
label.text = "Hello" + player_name
var text = "local variable"
label.text == "comparison"
'''
        found = list(script_findings(source))
        self.assertEqual([(p, t) for _, p, t, _ in found], [
            ("text", 'Hello "friend"'), ("tooltip_text", "你好")])

    def test_scene_nodes_and_properties(self):
        source = '''[gd_scene format=3]
[ext_resource type="Texture2D" path="res://a.png" id="1"]
[node name="Greeting" type="Label"]
text = "Hello\\nworld"
[node name="Search" type="LineEdit"]
placeholder_text = "Search"
text = "User input"
[node name="Texture" type="TextureRect"]
texture = "not a label"
text = "not a UI text property"
[node name="Dialog" type="AcceptDialog"]
dialog_text = "Continue?"
title = "Confirm"
[sub_resource type="Resource" id="r"]
text = "not UI"
'''
        self.assertEqual([(p, t) for _, p, t, _ in scene_findings(source)], [
            ("text", "Hello\nworld"), ("placeholder_text", "Search"), ("text", "User input"),
            ("dialog_text", "Continue?"), ("title", "Confirm")])

    def test_escapes_and_csv_formula_protection(self):
        self.assertEqual(decode_string(r'"\u4f60\u597d"'), "你好")
        self.assertIsNone(decode_string(r'"\q"'))
        self.assertIsNone(decode_string('"a" + "b"'))
        self.assertEqual(csv_safe(" =1+1"), "' =1+1")
        self.assertEqual(csv_safe("\ttext"), "'\ttext")
        self.assertEqual(csv_safe("Hello"), "Hello")

    def test_scan_cli_and_preserve_inputs(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "project"
            root.mkdir()
            (root / ".godot").mkdir()
            (root / ".godot" / "ignored.gd").write_text('a.text = "Hidden"', encoding="utf-8")
            src = root / "ui.gd"
            original = 'label.text = "Hello"\nlabel.tooltip_text = "=sum(A1)"\n'
            src.write_text(original, encoding="utf-8")
            (root / "bad.gd").write_bytes(b"\xff")
            first = scan(root)
            self.assertEqual(len(first["candidates"]), 2)
            self.assertEqual(len(first["skipped"]), 1)
            self.assertEqual(first, scan(root))
            out = Path(temp) / "result.json"
            cli = Path(__file__).with_name("audit.py")
            args = [sys.executable, str(cli), str(root), "--output", str(out)]
            subprocess.run(args, check=True, capture_output=True)
            self.assertEqual(json.loads(out.read_text(encoding="utf-8")), first)
            self.assertNotEqual(subprocess.run(args, capture_output=True).returncode, 0)
            dest = Path(temp) / "result.csv"
            subprocess.run([sys.executable, str(cli), str(root), "--output", str(dest),
                            "--format", "csv"], check=True, capture_output=True)
            with dest.open(encoding="utf-8", newline="") as f:
                rows = list(csv.DictReader(f))
            self.assertEqual(rows[1]["text"], "'=sum(A1)")
            self.assertEqual(src.read_text(encoding="utf-8"), original)

    def test_example_project(self):
        root = Path(__file__).parent / "fixtures" / "demo"
        findings = scan(root)["candidates"]
        self.assertEqual({r["text"] for r in findings}, {
            "Welcome to the harbor", "Start shift", "Begin a new shift",
            "Search cargo", "Harbor operations"})
        self.assertEqual(len(findings), 5)
        self.assertTrue(all(r["suggested_key"].startswith("UI_") for r in findings))


if __name__ == "__main__":
    unittest.main()
