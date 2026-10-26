#!/usr/bin/env python3
"""Package the approved delivery assets, excluding dependencies and QA files."""
from hashlib import sha256
from pathlib import Path
from shutil import copyfile
from zipfile import ZIP_DEFLATED, ZipFile

brand = Path(__file__).resolve().parent.parent
roots = [
    "README.md", "PDFly-charte-graphique.pdf", "figma-source.json",
    "colors.json", "tokens.json", "svg", "png", "web", "fonts", "scripts",
]
files = []
for name in roots:
    path = brand / name
    if not path.exists():
        raise FileNotFoundError(path)
    files.extend([path] if path.is_file() else [
        item for item in path.rglob("*")
        if item.is_file() and "node_modules" not in item.parts
        and "__pycache__" not in item.parts and item.name != ".DS_Store"
    ])
files.sort()
manifest = brand / "SHA256SUMS.txt"
manifest.write_text("".join(
    f"{sha256(path.read_bytes()).hexdigest()}  {path.relative_to(brand).as_posix()}\n"
    for path in files
))
files.append(manifest)
archive = brand / "PDFly-brand-kit.zip"
with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=9) as output:
    for path in files:
        output.write(path, Path("PDFly-brand-kit") / path.relative_to(brand))
with ZipFile(archive) as check:
    assert check.testzip() is None, "Archive integrity failure"
    assert len(check.namelist()) == len(files)
    assert not any("node_modules" in name or name.endswith(".zip") for name in check.namelist())
public_brand = brand.parent / "public" / "brand"
if public_brand.is_dir():
    copyfile(archive, public_brand / archive.name)
    copyfile(brand / "PDFly-charte-graphique.pdf", public_brand / "PDFly-charte-graphique.pdf")
print(f"Validated {archive.name}: {len(files)} files, {archive.stat().st_size:,} bytes")
