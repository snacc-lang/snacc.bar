"""Takes the plate apart for the front page: the forest, and before it everything that lives there. `uv run scene.py` writes both to `made/web`.

They have the size of the plate, so the page lays them on each other and puts the word in between.
"""
# /// script
# dependencies = ["numpy", "pillow", "scipy"]
# ///
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor

from trace import FINER, INK, finer, lines

HERE = Path(__file__).parent
WEB = HERE.parents[1] / "made/web"
WIDE = 2400  # pixels, sharp on a wide screen
STEPS = 16  # of transparency at an edge


def soft(bitmap, size):
    """How much of each pixel is covered."""
    grey = Image.fromarray((bitmap*255).astype("uint8")).resize(size, Image.BOX)
    return np.round(np.asarray(grey)/255*STEPS)/STEPS


def save(name, colour, cover):
    """One colour or a picture in several, as far as it covers the ground."""
    image = np.zeros((*cover.shape, 4), "uint8")
    image[..., :3], image[..., 3] = colour, np.round(cover*255)
    Image.fromarray(image).save(WEB / f"{name}.webp", lossless=True, method=6)


if __name__ == "__main__":
    palette = json.loads((HERE.parent / "palettes.json").read_text())["midnight"]
    paper, ink = (np.array(ImageColor.getrgb(palette[role]["hex"]), float) for role in ("paper", "ink"))
    plate = finer("plate.jpg")
    parts = [lines(name) for name in ("third", "pair", "acorns")]
    shape = np.any([whole for _, whole, _ in parts], axis=0)
    size = (WIDE, round(WIDE*plate.shape[0]/plate.shape[1]))
    forest = soft((plate < INK) & ~shape, size)
    save("forest", ink, forest)
    save("forest-dark", paper, forest)
    for name, print, ground, front in (("scene", "ink", paper, ink), ("scene-dark", "light", ink, paper)):
        drawn = np.any([both[print] for both, _, _ in parts], axis=0)
        cover, over = soft(shape | drawn, size), soft(drawn, size)[..., None]
        save(name, np.round(ground + (front-ground)*over), cover)
