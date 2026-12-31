"""Draws the single chipmunk in braille, for a dark terminal: `uv run terminal.py` writes `made/terminal.txt`."""
# /// script
# dependencies = ["numpy", "pillow", "scipy"]
# ///
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
WIDE = 64  # characters, each two dots wide and four high
TONES = 4  # few, so that the dots make even patterns and not noise
DEEPER = 1.8  # over 1, the dark fur stays empty and the stripes stand out
WEIGHTS = np.array([[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]])  # of the dots in a braille character
ORDER = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16  # Bayer's


def grey(path):
    return np.asarray(Image.open(HERE / path).convert("L"), dtype=np.float32) / 255


def animal():
    alpha = grey("cut/single.png")
    parts, _ = nd.label(alpha > 0.5)
    alpha = np.where(nd.binary_dilation(parts == 1 + np.argmax(np.bincount(parts.ravel())[1:]), iterations=3), alpha, 0)
    rows, columns = np.nonzero(alpha > 0.5)
    box = np.s_[rows.min():rows.max()+1, columns.min():columns.max()+1]
    return grey("cut/plate.jpg")[box], alpha[box]


def dots():
    plate, alpha = animal()
    width = WIDE*2
    dot = plate.shape[1]/width
    size = width, round(plate.shape[0]/dot/4)*4

    # the lines of the engraver are finer than a dot, and would beat against the grid
    def smooth(by):
        return nd.gaussian_filter(plate*alpha, by) / np.maximum(nd.gaussian_filter(alpha, by), 1e-3)

    near, far = smooth(0.8*dot), smooth(3.2*dot)
    tone, inside = (np.asarray(Image.fromarray(v.astype(np.float32)).resize(size, Image.BOX)) for v in (near + 1.6*(near-far), alpha))
    inside = inside > 0.5
    dark, light = np.quantile(tone[inside], [0.1, 0.9])
    tone = np.round(np.clip((tone-dark)/(light-dark), 0, 1)**DEEPER*TONES)/TONES
    order = np.tile(ORDER, (size[1]//4, size[0]//4))
    # without its outline the dark back is lost in a dark terminal
    return (tone > order) & inside | inside & ~nd.binary_erosion(inside)


if __name__ == "__main__":
    grid = dots()
    cells = grid.reshape(grid.shape[0]//4, 4, WIDE, 2).transpose(0, 2, 1, 3)
    lines = ["".join(chr(0x2800 + int((cell*WEIGHTS).sum())) for cell in row).rstrip("\u2800") for row in cells]
    (HERE.parent / "made/terminal.txt").write_text("\n".join(lines) + "\n")
