"""Merge local CSV and XLSX files without modifying the inputs."""
import argparse
import csv
import json
import os
import shutil
import tempfile
import zipfile
from datetime import date, datetime, time
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.utils.exceptions import InvalidFileException

RESERVED = ('_source_file', '_source_sheet', '_source_row')
MAX_COLUMNS = 256


def key(value):
    return str(value).strip().casefold()


def cell_text(value):
    if value is None:
        return ''
    if isinstance(value, (datetime, date, time)):
        return value.isoformat()
    if isinstance(value, bool):
        return 'true' if value else 'false'
    return str(value)


def load_mapping(path):
    if not path:
        return {}
    raw = json.loads(Path(path).read_text(encoding='utf-8-sig'))
    if not isinstance(raw, dict):
        raise ValueError('Mapping must be a JSON object of alias to canonical name')
    result = {}
    for alias, name in raw.items():
        if not isinstance(name, str) or not key(alias) or not key(name):
            raise ValueError('Mapping names must be nonempty strings')
        alias_key, canonical = key(alias), name.strip()
        if alias_key in result and result[alias_key] != canonical:
            raise ValueError('Conflicting mapping aliases')
        result[alias_key] = canonical
    for name in list(result.values()):
        if key(name) in result and key(result[key(name)]) != key(name):
            raise ValueError('Mapping chains are not supported')
        result.setdefault(key(name), name)
    if set(result) & set(RESERVED) or any(key(v) in RESERVED for v in result.values()):
        raise ValueError('Mapping uses a reserved source column')
    return result


def csv_rows(path):
    with path.open('rb') as stream:
        prefix = stream.read(2)
    encoding = 'utf-16' if prefix in (b'\xff\xfe', b'\xfe\xff') else 'utf-8-sig'
    with path.open(encoding=encoding, newline='') as stream:
        reader = csv.reader(stream, strict=True)
        for number, row in enumerate(reader, 1):
            yield number, row


def workbook_sheets(path):
    book = load_workbook(path, read_only=True, data_only=False, keep_links=False)
    try:
        for sheet in book.worksheets:
            if sheet.sheet_state != 'visible':
                yield sheet.title, None
                continue
            if sheet.max_column and sheet.max_column > MAX_COLUMNS:
                raise ValueError(f'{path.name} {sheet.title}: excessive worksheet columns')
            yield sheet.title, enumerate(sheet.iter_rows(values_only=True), 1)
    finally:
        book.close()


def merge(source, destination, mapping=None, max_rows=100000, dedupe=True):
    source, destination = Path(source).resolve(), Path(destination).resolve()
    mapping = mapping or {}
    if not source.is_dir() or destination.exists() or not destination.parent.is_dir():
        raise ValueError('Use an existing input folder and a new output folder under an existing parent')
    if not 1 <= max_rows <= 100000:
        raise ValueError('max_rows must be between 1 and 100000')
    files = sorted((p for p in source.iterdir() if p.suffix.lower() in ('.csv', '.xlsx')),
                   key=lambda p: (p.name.casefold(), p.name))
    if not files:
        raise ValueError('No CSV or XLSX files found in input folder')
    if any(p.is_symlink() or not p.is_file() for p in files):
        raise ValueError('Input files must be regular files, not symbolic links')
    columns, column_index, rows, seen = [], {}, [], {}
    report = {'files': [], 'warnings': [], 'duplicates': [], 'input_rows': 0,
              'formula_like_values': 0, 'deduplication': dedupe}
    for path in files:
        sheets = [('', csv_rows(path))] if path.suffix.lower() == '.csv' else workbook_sheets(path)
        for sheet, records in sheets:
            if records is None:
                report['warnings'].append(f'{path.name}: skipped hidden sheet {sheet}')
                continue
            iterator = iter(records)
            first = next(iterator, None)
            if first is None:
                report['warnings'].append(f'{path.name} {sheet}: empty sheet')
                continue
            _, header = first
            header = list(header)
            while header and header[-1] is None:
                header.pop()
            if not header or len(header) > MAX_COLUMNS or any(not key(x) if x is not None else True for x in header):
                raise ValueError(f'{path.name} {sheet}: blank or excessive header columns')
            names = [mapping.get(key(x), str(x).strip()) for x in header]
            keys = [key(x) for x in names]
            if len(set(keys)) != len(keys) or set(keys) & set(RESERVED):
                raise ValueError(f'{path.name} {sheet}: duplicate or reserved header after mapping')
            for name, name_key in zip(names, keys):
                if name_key not in column_index:
                    if len(columns) >= MAX_COLUMNS:
                        raise ValueError('Combined column count exceeds limit')
                    column_index[name_key] = len(columns)
                    columns.append(name)
                if mapping and name_key not in {key(v) for v in mapping.values()}:
                    report['warnings'].append(f'{path.name} {sheet}: unmapped column {name}')
            indexes = [column_index[k] for k in keys]
            local_count = 0
            for number, values in iterator:
                values = list(values)
                if any(cell_text(v) for v in values[len(header):]):
                    raise ValueError(f'{path.name} {sheet} row {number}: data beyond header')
                values = [cell_text(v) for v in values[:len(header)]]
                values += [''] * (len(header) - len(values))
                if not any(values):
                    continue
                report['input_rows'] += 1
                local_count += 1
                if report['input_rows'] > max_rows:
                    raise ValueError('Input row limit exceeded')
                report['formula_like_values'] += sum(v.startswith(('=', '+', '-', '@')) for v in values)
                row = dict(zip(indexes, values))
                # Missing columns and empty cells are equivalent for exact deduplication.
                signature = tuple(sorted((i, v) for i, v in row.items() if v != ''))
                origin = [path.name, sheet, number]
                if dedupe and signature in seen:
                    report['duplicates'].append({'source': origin, 'first': seen[signature]})
                    continue
                if dedupe:
                    seen[signature] = origin
                rows.append((row, origin))
            report['files'].append({'file': path.name, 'sheet': sheet, 'rows': local_count})
    if not columns:
        raise ValueError('No visible, nonempty header found')
    report['output_rows'] = len(rows)
    report['columns'] = columns + list(RESERVED)
    def validate_text(value):
        if isinstance(value, str) and (len(value) > 32767 or ILLEGAL_CHARACTERS_RE.search(value)
                                       or any(0xD800 <= ord(c) <= 0xDFFF for c in value)):
            raise ValueError('A value exceeds Excel text limits or contains illegal control characters')
    for value in report['columns']:
        validate_text(value)
    for row, origin in rows:
        for value in (*row.values(), *origin):
            validate_text(value)
    destination.parent.mkdir(parents=True, exist_ok=True)
    temporary = Path(tempfile.mkdtemp(prefix='.folder-merger-', dir=destination.parent))
    try:
        book = Workbook(write_only=True)
        sheet = book.create_sheet('Merged')
        from openpyxl.cell import WriteOnlyCell
        def literal(value):
            cell = WriteOnlyCell(sheet, value=value)
            if isinstance(value, str):
                cell.data_type = 's'  # Never turn untrusted text into an Excel formula.
            return cell
        sheet.append([literal(v) for v in report['columns']])
        for row, origin in rows:
            sheet.append([literal(row.get(i, '')) for i in range(len(columns))] +
                         [literal(v) for v in origin])
        book.save(temporary / 'merged.xlsx')
        (temporary / 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n',
                                               encoding='utf-8')
        if destination.exists():
            raise ValueError('Output folder already exists')
        os.rename(temporary, destination)
    finally:
        if temporary.exists():
            shutil.rmtree(temporary)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', help='Folder of CSV and XLSX files, nonrecursive')
    parser.add_argument('destination', help='New output folder')
    parser.add_argument('--mapping', help='UTF-8 JSON object mapping aliases to canonical headers')
    parser.add_argument('--max-rows', type=int, default=100000)
    parser.add_argument('--keep-duplicates', action='store_true')
    args = parser.parse_args()
    try:
        report = merge(args.source, args.destination, load_mapping(args.mapping),
                       args.max_rows, not args.keep_duplicates)
    except (OSError, ValueError, UnicodeError, csv.Error, KeyError,
            zipfile.BadZipFile, InvalidFileException) as exc:
        parser.exit(2, f'Error: {exc}\n')
    print(f"Wrote {report['output_rows']} rows; {len(report['duplicates'])} duplicates; "
          f"{len(report['warnings'])} warnings.")


if __name__ == '__main__':
    main()
