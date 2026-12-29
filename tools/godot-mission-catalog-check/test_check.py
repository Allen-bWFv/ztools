import unittest
from check import FIELDS, reject_constant, unique_object, validate


def mission(ident="one"):
    return {key: ident if key == "id" else "value" for key in FIELDS}


class CatalogTests(unittest.TestCase):
    def test_valid_and_empty(self):
        self.assertEqual(validate([mission(), mission("two")]), [])
        self.assertEqual(validate([]), [])

    def test_missing_and_wrong_types(self):
        item = mission()
        item["title"] = "  "
        del item["risk"]
        item["duration"] = 12
        self.assertEqual(len(validate([item, None])), 4)

    def test_duplicate_ids(self):
        self.assertEqual(validate([mission(), mission()]), ["entry 2: duplicate id"])

    def test_root_and_json_guards(self):
        self.assertEqual(validate({}), ["root: expected an array"])
        with self.assertRaises(ValueError):
            unique_object([("a", 1), ("a", 2)])
        with self.assertRaises(ValueError):
            reject_constant("NaN")


if __name__ == "__main__":
    unittest.main()
