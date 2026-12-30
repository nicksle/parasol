#!/usr/bin/env python3
"""Photography pipeline: media/ (originals) -> public/img/ (what ships).

Run it when the photography changes, not on every build:

    python3 -m pip install --user pillow      # once
    npm run images

WHY THIS EXISTS. The pitch cut shipped 1600px JPEGs into tiles the carousel
draws about 300px wide, and three more at full size behind the doorways. That
is roughly 2.5 MB of pixels for about 400 kB of picture, all of it on the
critical path of a page whose whole argument is the room.

WHY IT IS NOT PART OF `npm run build`. The derivatives are committed. A build
that needed Python and Pillow would fail in CI, on a fresh clone, and on
anyone's machine but this one -- and the inputs change about twice a year.
Generate, commit, forget.

The manifest is the point of the whole exercise: intrinsic width and height
land in the markup as `width`/`height` attributes, which is most of the CLS
budget, and they cannot drift from the files because nobody types them.
`spare-*.jpg` is the bench -- kept in media/, never derived, never shipped.
"""

import json
import pathlib
import sys

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Pillow is not installed:  python3 -m pip install --user pillow")

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "media"
OUT = ROOT / "public" / "img"
# The manifest is imported by app/content/media.ts, so it lives in app/ where
# the type system can see it -- not in public/, which is copied verbatim and
# would ship the file to visitors for no reason.
MANIFEST = ROOT / "app" / "content" / "data" / "images.json"

# The four the layout actually asks for. A mosaic tile is ~270-440 CSS px and a
# doorway plate is ~980, so 480 and 1200 do most of the work and 1600 exists
# for a 2x plate. Anything wider than the original is skipped rather than
# upscaled -- an upscale is bytes spent on invented detail.
#
# The quality numbers are low on purpose. Eight of the eleven photographs are
# carousel tiles: five of those are drawn blurred, and none is drawn larger
# than about 440 CSS px. Quality that survives a 7px Gaussian is quality
# nobody is going to see.
WIDTHS = (480, 800, 1200, 1600)

WEBP_QUALITY = 70
JPEG_QUALITY = 76


def derive(path):
    with Image.open(path) as im:
        im = im.convert("RGB")
        w, h = im.size
        widths = [x for x in WIDTHS if x <= w] or [w]
        if w not in widths:
            widths.append(w)
        widths.sort()

        for target in widths:
            resized = im if target == w else im.resize(
                (target, round(h * target / w)), Image.LANCZOS
            )
            stem = "%s-%d" % (path.stem, target)
            resized.save(OUT / (stem + ".webp"), "WEBP", quality=WEBP_QUALITY, method=6)
            resized.save(
                OUT / (stem + ".jpg"), "JPEG",
                quality=JPEG_QUALITY, optimize=True, progressive=True,
            )

    return {"name": path.stem, "width": w, "height": h, "widths": widths}


def main():
    if not SRC.is_dir():
        sys.exit("no originals at %s" % SRC)
    OUT.mkdir(parents=True, exist_ok=True)
    MANIFEST.parent.mkdir(parents=True, exist_ok=True)

    sources = sorted(p for p in SRC.glob("*.jpg") if not p.name.startswith("spare-"))
    if not sources:
        sys.exit("no photographs in %s" % SRC)

    entries = [derive(p) for p in sources]
    MANIFEST.write_text(
        json.dumps({e["name"]: e for e in entries}, indent=2, sort_keys=True) + "\n"
    )

    total = sum(f.stat().st_size for f in OUT.iterdir() if f.is_file())
    print("%d photographs -> %s  (%.0f kB total)" % (len(entries), OUT.relative_to(ROOT), total / 1024))
    for e in entries:
        print("  %-24s %dx%d  %s" % (e["name"], e["width"], e["height"], e["widths"]))


if __name__ == "__main__":
    main()
