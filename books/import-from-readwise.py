import argparse
import json
import re
from datetime import date
from pathlib import Path


def import_book(source):
    heading, *quotes = re.split(r"\n[ \t]*\n+", source.read_text(encoding="utf-8-sig").strip())
    title, _, author = heading.lstrip("#").strip().rpartition(" by ")
    title, author = title.strip(), author.strip()
    slug = re.sub(r"[\W_]+", "-", title.lower()).strip("-")
    if not slug or not author or not quotes:
        raise ValueError("Expected '# Title by Author' followed by highlights")

    # JSON-quoted strings are valid YAML scalars, even with colons or newlines.
    lines = [
        "---",
        "title: " + json.dumps(title, ensure_ascii=False),
        "author: " + json.dumps(author, ensure_ascii=False),
        f"read_at: {date.today()}",
        "quotes:",
    ]
    lines.extend("  - raw: " + json.dumps(q.strip(), ensure_ascii=False) for q in quotes)
    output = Path(f"{slug}.md")
    with output.open("x", encoding="utf-8") as book:
        book.write("\n".join([*lines, "---", ""]))
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create one book in the current directory.")
    parser.add_argument("export_file_path", type=Path)
    args = parser.parse_args()
    try:
        print(f"Created {import_book(args.export_file_path)}")
    except (OSError, ValueError) as error:
        parser.error(str(error))
