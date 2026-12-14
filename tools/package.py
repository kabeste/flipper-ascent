"""Zip dist/ for itch.io, with index.html at the top level. Run with: npm run package"""
import pathlib
import zipfile

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "flipper-ascent-itch.zip"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted((root / "dist").rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(root / "dist").as_posix())
    print(f"{out.name}: {out.stat().st_size // 1024} KB")
    print("\n".join(z.namelist()))
