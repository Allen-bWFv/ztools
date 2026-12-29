"""Check a mission catalog without changing or uploading it."""
import argparse
import json
from pathlib import Path
import sys

FIELDS = ("id", "code", "zone", "title", "description", "duration", "risk")
MAX_BYTES = 8 * 1024 * 1024


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON object key")
        result[key] = value
    return result


def reject_constant(value):
    raise ValueError("nonstandard JSON number")


def validate(data):
    if not isinstance(data, list):
        return ["root: expected an array"]
    issues, seen = [], set()
    for index, entry in enumerate(data, 1):
        prefix = f"entry {index}"
        if not isinstance(entry, dict):
            issues.append(f"{prefix}: expected an object")
            continue
        for field in FIELDS:
            value = entry.get(field)
            if not isinstance(value, str) or not value.strip():
                issues.append(f"{prefix}: {field} must be a nonempty string")
        ident = entry.get("id")
        if isinstance(ident, str) and ident.strip():
            if ident in seen:
                issues.append(f"{prefix}: duplicate id")
            seen.add(ident)
    return issues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalog", type=Path, help="UTF-8 JSON catalog")
    args = parser.parse_args()
    try:
        with args.catalog.open("rb") as f:
            raw = f.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError("file exceeds 8 MiB")
        data = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=unique_object,
                          parse_constant=reject_constant)
    except (OSError, UnicodeError, ValueError, RecursionError) as exc:
        print(f"Cannot read catalog: {exc}", file=sys.stderr)
        return 2
    issues = validate(data)
    for issue in issues:
        print(issue, file=sys.stderr)
    if issues:
        return 1
    print(f"OK: {len(data)} mission entries")
    return 0


if __name__ == "__main__":
    sys.exit(main())
