import unittest
from babel.messages.catalog import Catalog
from reproduce import coverage


class CoverageTests(unittest.TestCase):
    def test_context_and_empty_missing(self):
        source = Catalog(locale='en')
        source.add('Open', context='verb')
        source.add('Open', context='adjective')
        source.add('Save')
        target = Catalog(locale='zh_CN')
        target.add('Open', string='打开', context='verb')
        target.add('Open', string='', context='adjective')
        target.add('Extra', string='额外')
        total, counts = coverage(source, target)
        self.assertEqual(total, 3)
        self.assertEqual(counts, {'compared': 1, 'empty_translation': 1,
                                  'missing_entry': 1, 'target_only': 1})

    def test_fuzzy_and_plural_shape(self):
        source = Catalog(locale='en')
        source.add(('One file', 'Many files'))
        source.add('Review')
        target = Catalog(locale='zh_CN')
        target.add('One file', string='文件')
        target.add('Review', string='检查', flags=['fuzzy'])
        _, counts = coverage(source, target)
        self.assertEqual(counts['plural_shape_mismatch'], 1)
        self.assertEqual(counts['fuzzy_entry'], 1)


if __name__ == '__main__':
    unittest.main()
