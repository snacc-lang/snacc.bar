"""Turns the plate and its cut-outs into prints of one colour, as curves: `uv run trace.py` writes them to `prints/`.

`ink` is the lines, for light grounds. `light` is what the lines leave open, for dark grounds, where the ground is the ink.
"""
# /// script
# dependencies = ["numpy", "pillow", "scipy"]
# ///
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
FINER = 4  # than the plate, so that the curves follow the grey of its scan
INK, LIGHT = 128, 108  # where grey becomes paper; a dark ground swallows thin light, so its lines are cut finer
FACE = (912, 222, 142)  # on the plate: middle and radius of the round portrait
HEAD = (905, 218, 128)  # middle and half a side of the square one, where the fur goes on to the edges
PRINTS = {"pair": ("pair", None, None), "single": ("single", None, None), "portrait": ("pair", FACE, "round"), "square": ("pair", HEAD, "square")}


def finer(path):
    im = Image.open(HERE / path).convert("L")
    return np.asarray(im.resize((im.width*FINER, im.height*FINER), Image.LANCZOS))


def lines(matte):
    """The two prints of one cut-out where it stands on the plate, its whole shape, and its cut-out."""
    plate, animal = finer("plate.jpg"), finer(f"{matte}.png") > 127
    parts, _ = nd.label(animal)
    animal = parts == 1 + np.argmax(np.bincount(parts.ravel())[1:])
    whole = nd.binary_fill_holes(animal)
    light = (plate >= LIGHT) & whole
    # what the grey edge of the scan leaves along the outline is thinner than any hair
    edge, block = nd.distance_transform_edt(whole) < 9, np.ones((3, 3))
    kept = nd.binary_propagation(nd.binary_erosion(light, block), mask=nd.binary_opening(light, block))
    return {"ink": (plate < INK) & animal, "light": np.where(edge, kept, light)}, whole, animal


def prints(matte, place, shape):
    both, _, animal = lines(matte)
    if place:
        x, y, r = (v*FINER for v in place)
        rows, columns = np.ogrid[:animal.shape[0], :animal.shape[1]]
        disc = shape == "square" or (columns-x)**2 + (rows-y)**2 <= r*r
        box = np.s_[y-r:y+r, x-r:x+r]
        return {k: (b & disc)[box] for k, b in both.items()}
    rows, columns = np.nonzero(animal)
    box = np.s_[rows.min():rows.max()+1, columns.min():columns.max()+1]
    return {k: b[box] for k, b in both.items()}


if __name__ == "__main__":
    out = HERE / "prints"
    out.mkdir(exist_ok=True)
    for name, (matte, place, shape) in PRINTS.items():
        for kind, bitmap in prints(matte, place, shape).items():
            path = out / f"{name}-{kind}.svg"
            pbm = Image.fromarray(~bitmap).convert("1")
            pbm.save(path.with_suffix(".pbm"))
            subprocess.run(["potrace", "--svg", "--flat", "-t", "12", "-a", "1.1", "-O", "0.6", "-u", "1", "-o", path, path.with_suffix(".pbm")], check=True)
            path.with_suffix(".pbm").unlink()
