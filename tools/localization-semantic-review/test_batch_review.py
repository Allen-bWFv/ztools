import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import batch_review as batch


class BatchTests(unittest.TestCase):
    def read(self, text):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'input.csv'
            path.write_text(text, encoding='utf-8')
            return batch.read_rows(path)

    def test_csv_quotes_bom_and_header_order(self):
        self.assertEqual(self.read('\ufefftarget,key,source\n"你好，世界",x,"Hello, world"\n'),
                         [{'source': 'Hello, world', 'target': '你好，世界'}])

    def test_invalid_input(self):
        for text in ('source,source,target\na,b,c\n', 'source,target\na,b,c\n',
                     'source,target\n', 'source,target\n"unclosed,b\n'):
            with self.assertRaises((ValueError, batch.csv.Error)):
                self.read(text)

    def test_structure_only_needs_no_model(self):
        with patch.object(batch, 'analyze', side_effect=AssertionError('model called')):
            result = batch.review([{'source': 'Gold {n} 2', 'target': '金币 3'},
                                   {'source': 'Door', 'target': ''}], True)
        self.assertEqual(result['reason_counts'], {'missing_target': 1, 'number_difference': 1,
                                                   'placeholder_difference': 1})
        self.assertNotIn('金币', str(result))

    def test_batch_boundaries_and_original_row_numbers(self):
        pairs = [{'source': str(i), 'target': '字'} for i in range(18)]
        pairs[1]['target'] = ''
        def fake(items):
            return {'results': [{'reasons': ['possible_row_mixup'],
                                 'possible_target_row': (i + 1) % len(items)}
                                for i in range(len(items))]}
        with patch.object(batch, 'analyze', side_effect=fake) as model:
            result = batch.review(pairs)
        self.assertEqual([len(c.args[0]) for c in model.call_args_list], [8, 8, 1])
        self.assertEqual(result['results'][0]['possible_target_row'], 3)
        self.assertEqual(result['results'][1]['reasons'], ['missing_target'])
        self.assertEqual(result['results'][8]['possible_target_row'], 1)
        self.assertEqual(result['results'][9]['possible_target_row'], 11)
        self.assertEqual(result['results'][17]['possible_target_row'], 18)

    def test_model_failure_and_invalid_peer_propagate(self):
        pairs = [{'source': 'Open', 'target': '打开'}]
        with patch.object(batch, 'analyze', side_effect=OSError()):
            with self.assertRaises(OSError):
                batch.review(pairs)
        with patch.object(batch, 'analyze', return_value={'results': [
                {'reasons': [], 'possible_target_row': 2}]}):
            with self.assertRaises(ValueError):
                batch.review(pairs)

    def test_limits_and_invalid_text(self):
        with patch.object(batch, 'MAX_ROWS', 1):
            with self.assertRaises(ValueError):
                self.read('source,target\na,b\nc,d\n')
        result = batch.review([{'source': 'x' * 301, 'target': 'y'},
                               {'source': 'a\x01', 'target': 'b'}], True)
        self.assertEqual(result['reason_counts'], {'invalid_control_source': 1, 'overlong_source': 1})


if __name__ == '__main__':
    unittest.main()
