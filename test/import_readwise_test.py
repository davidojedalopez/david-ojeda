import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


class ReadwiseTest(unittest.TestCase):
    def test_import_creates_one_book_and_protects_existing_notes(self):
        importer = Path(__file__).resolve().parents[1] / "books/import-from-readwise.py"
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "export.txt"
            source.write_text('# Book by Example by Zoë\n\nOne: "quote"\n\nSecond', encoding="utf-8")
            command = [sys.executable, str(importer), str(source)]
            subprocess.run(command, cwd=root, check=True, capture_output=True)
            book = root / "book-by-example.md"
            self.assertEqual(set(root.iterdir()), {source, book})
            text = book.read_text(encoding="utf-8")
            self.assertIn('author: "Zoë"', text)
            self.assertIn('quotes:\n  - raw: "One: \\"quote\\""\n  - raw: "Second"', text)
            book.write_text("personal notes", encoding="utf-8")
            result = subprocess.run(command, cwd=root, capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(book.read_text(encoding="utf-8"), "personal notes")
