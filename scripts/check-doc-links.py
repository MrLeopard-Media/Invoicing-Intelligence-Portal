"""Check repository-relative Markdown links without network access."""
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
failures = []
count = 0
files = [root / "README.md", *sorted((root / "docs").rglob("*.md"))]
for path in files:
    for target in re.findall(r"\[[^\]]+\]\(([^)]+)\)", path.read_text()):
        if "://" in target or target.startswith("#"):
            continue
        target = target.split("#", 1)[0]
        count += 1
        if not (path.parent / target).resolve().exists():
            failures.append(f"{path.relative_to(root)}: {target}")
if failures:
    print("Broken links:\n" + "\n".join(failures))
    sys.exit(1)
print(f"PASS: {count} local links across {len(files)} Markdown files")
