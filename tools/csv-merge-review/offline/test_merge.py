import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from openpyxl import Workbook, load_workbook
from merge import load_mapping, merge


class MergeTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.src = self.root / 'input'
        self.src.mkdir()
        self.out = self.root / 'output'

    def tearDown(self):
        self.tmp.cleanup()

    def csv(self, name, content, encoding='utf-8'):
        (self.src/name).write_text(content, encoding=encoding)

    def mapping(self, content):
        p = self.root/'mapping.json'
        p.write_text(json.dumps(content), encoding='utf8')
        return load_mapping(p)

    def values(self):
        book = load_workbook(self.out/'merged.xlsx', read_only=True, data_only=False)
        try:
            return list(book.active.values)
        finally:
            book.close()

    def test_cross_format_mapping_dedup_and_provenance(self):
        self.csv('a.csv', 'client,amount\nAda,10\n', 'utf-8-sig')
        wb = Workbook()
        wb.active.append(['Customer', 'amount', 'region'])
        wb.active.append(['Ada', '10', None])
        wb.active.append(['Bo', 20, 'East'])
        wb.save(self.src/'b.xlsx')
        report = merge(self.src, self.out, self.mapping({'client': 'Customer', 'Customer': 'Customer'}))
        self.assertEqual(report['input_rows'], 3)
        self.assertEqual(report['output_rows'], 2)
        self.assertEqual(report['duplicates'][0]['first'], ['a.csv', '', 2])
        self.assertTrue(any('unmapped column region' in w for w in report['warnings']))
        self.assertEqual(self.values()[0], ('Customer', 'amount', 'region', '_source_file', '_source_sheet', '_source_row'))
        self.assertEqual(self.values()[2][-3:], ('b.xlsx', 'Sheet', 3))

    def test_formulas_remain_text(self):
        self.csv('a.csv', 'value\n=1+1\n+SUM(A1)\n')
        report = merge(self.src, self.out)
        wb = load_workbook(self.out/'merged.xlsx', read_only=True, data_only=False)
        try:
            cells = list(wb.active.rows)
            self.assertEqual(cells[1][0].value, '=1+1')
            self.assertEqual(cells[1][0].data_type, 's')
            self.assertEqual(cells[2][0].data_type, 's')
        finally:
            wb.close()
        self.assertEqual(report['formula_like_values'], 2)

    def test_no_implicit_value_trimming(self):
        self.csv('a.csv', 'name\nAda\n Ada\nAda\n')
        report = merge(self.src, self.out)
        self.assertEqual(report['output_rows'], 2)
        self.assertEqual(self.values()[2][0], ' Ada')

    def test_keep_duplicates(self):
        self.csv('a.csv', 'name\nAda\nAda\n')
        self.assertEqual(merge(self.src, self.out, dedupe=False)['output_rows'], 2)

    def test_mapping_collision_fails_without_output(self):
        self.csv('a.csv', 'client,customer\nAda,Bo\n')
        with self.assertRaisesRegex(ValueError, 'duplicate or reserved'):
            merge(self.src, self.out, self.mapping({'client': 'customer'}))
        self.assertFalse(self.out.exists())

    def test_reserved_and_chained_mapping_rejected(self):
        for mapping in ({'a': '_source_file'}, {'a': 'b', 'b': 'c'}):
            with self.assertRaises(ValueError):
                self.mapping(mapping)

    def test_row_limit_and_existing_output_preserved(self):
        self.csv('a.csv', 'name\nAda\nBo\n')
        with self.assertRaisesRegex(ValueError, 'row limit'):
            merge(self.src, self.out, max_rows=1)
        self.assertFalse(self.out.exists())
        self.out.mkdir()
        (self.out/'keep.txt').write_text('keep')
        with self.assertRaises(ValueError):
            merge(self.src, self.out)
        self.assertEqual((self.out/'keep.txt').read_text(), 'keep')

    def test_hidden_sheets_skipped(self):
        wb = Workbook()
        wb.active.append(['name'])
        wb.active.append(['Ada'])
        wb.create_sheet('Private').sheet_state = 'hidden'
        wb.save(self.src/'a.xlsx')
        report = merge(self.src, self.out)
        self.assertEqual(report['output_rows'], 1)
        self.assertTrue(any('hidden sheet Private' in w for w in report['warnings']))

    def test_utf16_and_multiline_csv(self):
        self.csv('a.csv', 'name,note\nAda,"one\ntwo"\n', 'utf-16')
        merge(self.src, self.out)
        self.assertEqual(self.values()[1][0], 'Ada')
        self.assertEqual(self.values()[1][1].replace('\r\n', '\n'), 'one\ntwo')

    def test_invalid_header_or_extra_data_fails(self):
        for content in ('name,,amount\nAda,x,3\n', 'name\nAda,extra\n', '_source_file\nx\n'):
            self.csv('a.csv', content)
            with self.assertRaises(ValueError):
                merge(self.src, self.out)
            self.assertFalse(self.out.exists())

    def test_excel_text_limit_fails_without_partial_output(self):
        self.csv('a.csv', 'name\n' + 'x' * 32768 + '\n')
        with self.assertRaisesRegex(ValueError, 'Excel text limits'):
            merge(self.src, self.out)
        self.assertFalse(self.out.exists())

    def test_documented_cli_example(self):
        here = Path(__file__).resolve().parent
        example = self.root/'example'
        subprocess.run([sys.executable, '-B', str(here/'make_example.py'), str(example)], check=True,
                       capture_output=True)
        result = subprocess.run([sys.executable, '-B', str(here/'merge.py'), str(example), str(self.out),
                                 '--mapping', str(here/'example-mapping.json')], check=True,
                                capture_output=True, text=True)
        self.assertIn('Wrote 3 rows; 1 duplicates', result.stdout)
        self.assertEqual(json.loads((self.out/'report.json').read_text())['input_rows'], 4)
        self.assertEqual(len(self.values()), 4)


if __name__ == '__main__':
    unittest.main()
