import tempfile
import unittest
from pathlib import Path
from cli import read_pairs


class CLITests(unittest.TestCase):
    def test_quoted_csv(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'sample.csv'
            path.write_text('\ufeffkey,source,target\nx,"Hello, world","你好，世界"\n', encoding='utf-8')
            self.assertEqual(read_pairs(path), [{'source': 'Hello, world', 'target': '你好，世界'}])

    def test_rejects_extra_rows_and_duplicate_headers(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'sample.csv'
            for text in ('source,target\n' + 'a,b\n' * 9, 'source,source,target\na,b,c\n'):
                path.write_text(text, encoding='utf-8')
                with self.assertRaises(ValueError):
                    read_pairs(path)
