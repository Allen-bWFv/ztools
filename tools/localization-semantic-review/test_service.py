import unittest
from unittest.mock import patch
import service


class Tests(unittest.TestCase):
    def test_local_client_refuses_redirects(self):
        self.assertIsNone(service.NoRedirect().redirect_request(None, None, 302, '', {}, 'https://example.com'))

    def test_validation(self):
        valid = {'pairs': [{'source': 'Open', 'target': '打开'}]}
        self.assertEqual(len(service.validate(valid)), 1)
        for bad in ({}, {'pairs': []}, {'pairs': [{'source': '', 'target': 'x'}]},
                    {'pairs': [{'source': 'x'*301, 'target': 'x'}]},
                    {'pairs': [{'source': '\x00', 'target': 'x'}]},
                    {'pairs': [{'source': 'x', 'target': 'y', 'url': 'x'}]}):
            with self.assertRaises(ValueError):
                service.validate(bad)

    def test_structure_and_cross_row(self):
        pairs = [{'source': 'Coins: {count} 20', 'target': '大门'},
                 {'source': 'Gate', 'target': '金币：{count} 20'}]
        class Response:
            def __enter__(self): return self
            def __exit__(self, *args): pass
        vectors = [[1, 0], [0, 1], [0, 1], [1, 0]]
        with patch.object(service.LOCAL_HTTP, 'open', return_value=Response()), \
             patch.object(service.json, 'load', return_value={'embeddings': vectors}):
            result = service.analyze(pairs)['results']
        self.assertEqual(result[0]['reasons'], ['placeholder_difference', 'number_difference', 'possible_row_mixup'])
        self.assertEqual(result[0]['possible_target_row'], 1)
        self.assertEqual(result[1]['possible_target_row'], 0)

    def test_single_row_no_semantic_claim(self):
        class Response:
            def __enter__(self): return self
            def __exit__(self, *args): pass
        with patch.object(service.LOCAL_HTTP, 'open', return_value=Response()), \
             patch.object(service.json, 'load', return_value={'embeddings': [[1, 0], [0, 1]]}):
            self.assertEqual(service.analyze([{'source': 'a', 'target': 'b'}])['results'][0]['reasons'], [])


if __name__ == '__main__':
    unittest.main()
