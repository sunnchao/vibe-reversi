"""Draw the share-card board illustration in the Snow Mist palette.

Writes the master and the two release copies as JPEG. Requires Pillow:
    python3 scripts/generate_table_art.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
WIDTH, HEIGHT = 1100, 733
CELL = 70
BOARD_X, BOARD_Y = 270, 86
BOARD = CELL * 8

BG = (243, 244, 247)
BOARD_FILL = (207, 214, 226)
GRID = (24, 43, 73, 46)
FRAME_LINE = (185, 194, 209)
STONE_BLACK = (19, 26, 38)
STONE_RING = (74, 90, 118)
INK = (20, 29, 43)

STONES = [
    (2, 2, "black"), (2, 3, "white"), (2, 5, "black"),
    (3, 2, "white"), (3, 4, "black"), (3, 6, "white"),
    (4, 2, "black"), (4, 3, "white"), (4, 5, "black"),
    (5, 3, "black"), (5, 4, "white"), (5, 6, "white"),
    (6, 2, "white"), (6, 5, "black"),
]
LAST = (4, 5)


def center(row: int, column: int) -> tuple[int, int]:
    return BOARD_X + column * CELL + CELL // 2, BOARD_Y + row * CELL + CELL // 2


def draw_stone(image: Image.Image, row: int, column: int, color: str) -> None:
    x, y = center(row, column)
    radius = 30
    shadow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse(
        (x - radius + 2, y - radius + 7, x + radius + 2, y + radius + 7),
        fill=(19, 26, 38, 46),
    )
    image.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(6)))

    draw = ImageDraw.Draw(image)
    if color == "black":
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=STONE_BLACK)
        # One soft top-left highlight only: two stacked ellipses read as a
        # blue blob once the card is scaled down to 80px.
        draw.ellipse(
            (x - radius + 6, y - radius + 5, x + radius - 18, y + radius - 20),
            fill=(40, 51, 68),
        )
    else:
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(255, 255, 255))
        draw.ellipse(
            (x - radius, y - radius, x + radius, y + radius),
            outline=STONE_RING,
            width=3,
        )
        draw.arc(
            (x - radius + 7, y - radius + 5, x + radius - 7, y + radius - 9),
            200, 320, fill=(246, 248, 252), width=4,
        )

    if (row, column) == LAST:
        ring = radius - 12
        draw.ellipse((x - ring, y - ring, x + ring, y + ring), outline=(255, 255, 255), width=4)
        draw.ellipse(
            (x - ring - 2, y - ring - 2, x + ring + 2, y + ring + 2),
            outline=INK,
            width=1,
        )


def render() -> Image.Image:
    image = Image.new("RGBA", (WIDTH, HEIGHT), BG + (255,))

    # Symmetric paper wash: an off-centre one left the board looking pasted on.
    wash = Image.new("RGBA", image.size, (0, 0, 0, 0))
    wash_draw = ImageDraw.Draw(wash)
    wash_draw.ellipse((-220, -140, WIDTH + 220, HEIGHT + 140), fill=(255, 255, 255, 120))
    image.alpha_composite(wash.filter(ImageFilter.GaussianBlur(120)))

    shadow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        (BOARD_X, BOARD_Y + 18, BOARD_X + BOARD, BOARD_Y + BOARD + 18),
        radius=30,
        fill=(24, 43, 73, 38),
    )
    image.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)))

    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(
        (BOARD_X, BOARD_Y, BOARD_X + BOARD, BOARD_Y + BOARD),
        radius=30,
        fill=BOARD_FILL,
        outline=FRAME_LINE,
        width=1,
    )

    grid = Image.new("RGBA", image.size, (0, 0, 0, 0))
    grid_draw = ImageDraw.Draw(grid)
    for step in range(1, 8):
        offset = step * CELL
        grid_draw.line(
            (BOARD_X + offset, BOARD_Y + 2, BOARD_X + offset, BOARD_Y + BOARD - 2),
            fill=GRID,
            width=1,
        )
        grid_draw.line(
            (BOARD_X + 2, BOARD_Y + offset, BOARD_X + BOARD - 2, BOARD_Y + offset),
            fill=GRID,
            width=1,
        )
    image.alpha_composite(grid)

    for row, column, color in STONES:
        draw_stone(image, row, column, color)
    return image.convert("RGB")


def save(image: Image.Image, path: Path, quality: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "JPEG", quality=quality, optimize=True, progressive=False)
    print(f"{path.relative_to(ROOT)}: {path.stat().st_size // 1024} KB")


art = render()
save(art, ROOT / "assets" / "reversi-table-source.jpg", 95)
save(art, ROOT / "assets" / "reversi-table.jpg", 86)
save(art, ROOT / "uniapp" / "static" / "reversi-table.jpg", 86)
