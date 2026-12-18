from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from zipfile import ZipFile
import importlib.util

spec = importlib.util.spec_from_file_location("addon_package", Path(__file__).with_name("package.py"))
addon_package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(addon_package)


class PackageTest(TestCase):
    def test_reproducible_and_scoped(self):
        with TemporaryDirectory() as folder:
            first, second = Path(folder) / "first.zip", Path(folder) / "second.zip"
            self.assertEqual(addon_package.package(first), addon_package.package(second))
            with ZipFile(first) as archive:
                names = archive.namelist()
                self.assertEqual(len(names), len(addon_package.FILES))
                self.assertTrue(all(name.startswith("addons/easyfunny_localization_qa/") for name in names))
                self.assertIn("addons/easyfunny_localization_qa/examples/.gdignore", names)
                self.assertIsNone(archive.testzip())
            with self.assertRaises(FileExistsError):
                addon_package.package(first)


if __name__ == "__main__":
    main()
