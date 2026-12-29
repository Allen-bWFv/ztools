"""Find likely untranslated Godot UI strings for human review. Never edits input."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import re

PROPERTIES = {"text", "tooltip_text", "placeholder_text", "dialog_text", "title"}
TEXT_NODES = {
    "Label", "RichTextLabel", "Button", "CheckBox", "CheckButton",
    "LinkButton", "MenuButton", "OptionButton", "LineEdit", "TextEdit",
}
WINDOW_NODES = {"Window", "AcceptDialog", "ConfirmationDialog", "FileDialog", "PopupPanel"}
SKIP_DIRS = {".git", ".godot", ".svn", "node_modules"}
IDENT = re.compile(r"[A-Za-z_][A-Za-z_0-9]*")
NODE = re.compile(r'^\[node\b.*?\btype="([^"]+)"')
PROPERTY = re.compile(r"^\s*([A-Za-z_]\w*)\s*=\s*")


def decode_string(raw: str) -> str | None:
    """Decode a conservative subset of Godot string escapes; reject unknown ones."""
    if len(raw) < 2 or raw[0] != raw[-1] or raw[0] not in "\"'":
        return None
    out = []
    i = 1
    end = len(raw) - 1
    escapes = {"n": "\n", "r": "\r", "t": "\t", '"': '"', "'": "'", "\\": "\\"}
    while i < end:
        c = raw[i]
        if c != "\\":
            if c == raw[0]:
                return None
            out.append(c)
            i += 1
            continue
        i += 1
        if i >= end:
            return None
        c = raw[i]
        if c in escapes:
            out.append(escapes[c])
            i += 1
        elif c == "u" and i + 4 < end and re.fullmatch(r"[0-9a-fA-F]{4}", raw[i + 1:i + 5]):
            value = int(raw[i + 1:i + 5], 16)
            if 0xD800 <= value <= 0xDFFF:
                return None
            out.append(chr(value))
            i += 5
        else:
            return None
    return "".join(out)


def tokens(source: str):
    """Yield code tokens with line numbers. Comments and multiline strings are skipped."""
    i, line = 0, 1
    while i < len(source):
        c = source[i]
        if c == "\n":
            line += 1
            i += 1
        elif c.isspace():
            i += 1
        elif c == "#":
            j = source.find("\n", i)
            i = len(source) if j < 0 else j
        elif c in "\"'":
            start, start_line = i, line
            triple = source.startswith(c * 3, i)
            delim = c * (3 if triple else 1)
            i += len(delim)
            closed = False
            while i < len(source):
                if source[i] == "\\":
                    i += 2
                elif source.startswith(delim, i):
                    i += len(delim)
                    closed = True
                    break
                elif source[i] == "\n" and not triple:
                    break
                else:
                    i += 1
            raw = source[start:i]
            line += raw.count("\n")
            yield ("string" if closed and not triple else "other", raw, start_line)
        else:
            m = IDENT.match(source, i)
            if m:
                yield ("id", m.group(), line)
                i = m.end()
            else:
                yield ("symbol", c, line)
                i += 1


def useful(value: str | None) -> bool:
    return value is not None and any(c.isalpha() for c in value)


def script_findings(source: str):
    ts = list(tokens(source))
    for i in range(len(ts) - 2):
        kind, prop, line = ts[i]
        if kind != "id" or prop not in PROPERTIES:
            continue
        if ts[i + 1][:2] != ("symbol", "=") or ts[i + 2][0] != "string":
            continue
        if ts[i + 1][2] != line or ts[i + 2][2] != line:
            continue
        # Require a standalone literal. Expressions, formatting and calls need manual inspection.
        if i + 3 < len(ts) and ts[i + 3][2] == line and ts[i + 3][:2] != ("symbol", ";"):
            continue
        # A bare property name may be a local variable, so only accept explicit member assignments.
        if i < 2 or ts[i - 1][:2] != ("symbol", ".") or ts[i - 2][0] != "id":
            continue
        value = decode_string(ts[i + 2][1])
        if useful(value):
            yield line, prop, value, "script member assignment"


def scene_findings(source: str):
    node = None
    for line, content in enumerate(source.splitlines(), 1):
        if content.startswith("["):
            m = NODE.match(content)
            node = m.group(1) if m else None
            continue
        m = PROPERTY.match(content)
        if not node or not m or m.group(1) not in PROPERTIES:
            continue
        prop = m.group(1)
        if prop == "text" and node not in TEXT_NODES:
            continue
        if prop in {"dialog_text", "title"} and node not in WINDOW_NODES:
            continue
        if prop == "placeholder_text" and node not in {"LineEdit", "TextEdit"}:
            continue
        raw = content[m.end():].strip()
        value = decode_string(raw)
        if useful(value):
            yield line, prop, value, "scene " + node


def scan(root: Path) -> dict:
    root = root.resolve()
    if not root.is_dir():
        raise ValueError("Input must be an existing project directory")
    rows, skipped = [], []
    def walk_error(exc):
        skipped.append({"path": str(Path(exc.filename).relative_to(root)), "reason": type(exc).__name__})

    for base, dirs, names in os.walk(root, followlinks=False, onerror=walk_error):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS and not (Path(base) / d).is_symlink())
        for name in sorted(names):
            path = Path(base) / name
            if path.suffix.lower() not in {".gd", ".tscn"} or path.is_symlink():
                continue
            rel = path.relative_to(root).as_posix()
            try:
                if path.stat().st_size > 2_000_000:
                    skipped.append({"path": rel, "reason": "file exceeds 2 MB"})
                    continue
                source = path.read_text(encoding="utf-8-sig")
            except (OSError, UnicodeError) as exc:
                skipped.append({"path": rel, "reason": type(exc).__name__})
                continue
            find = script_findings if path.suffix.lower() == ".gd" else scene_findings
            for line, prop, value, reason in find(source):
                digest = hashlib.sha256((rel + "\0" + prop + "\0" + value).encode()).hexdigest()[:12].upper()
                rows.append({"path": rel, "line": line, "property": prop, "text": value,
                             "reason": reason, "suggested_key": "UI_" + digest})
    rows.sort(key=lambda r: (r["path"], r["line"]))
    return {"format_version": 1, "candidates": rows, "skipped": skipped}


def csv_safe(value):
    # Spreadsheet applications can interpret untrusted text as a formula.
    s = str(value)
    return "'" + s if s.startswith(("\t", "\r", "\n")) or s.lstrip().startswith(("=", "+", "-", "@")) else s


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("project", type=Path)
    p.add_argument("--output", required=True, type=Path, help="New report file; existing files are never overwritten")
    p.add_argument("--format", choices=("json", "csv"), default="json")
    a = p.parse_args()
    result = scan(a.project)
    # Exclusive creation protects source files and prior reports.
    with a.output.open("x", encoding="utf-8", newline="") as f:
        if a.format == "json":
            json.dump(result, f, ensure_ascii=False, indent=2)
            f.write("\n")
        else:
            fields = ["path", "line", "property", "text", "reason", "suggested_key"]
            writer = csv.writer(f)
            writer.writerow(fields)
            for row in result["candidates"]:
                writer.writerow([csv_safe(row[k]) for k in fields])
    print(f"{len(result['candidates'])} candidates; {len(result['skipped'])} skipped files")


if __name__ == "__main__":
    main()
