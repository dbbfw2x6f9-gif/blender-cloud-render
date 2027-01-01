"""memory_bedroom: Eli's bedroom for the lost-memory episode (custom set).

Bed with notes spilling from underneath on screen-left, morning window and a
calendar stuck on "1" on the back wall, a wall of old notes on screen-right
(the twist reveal), wardrobe, desk and bookshelf. Indoor cutaway walls.
"""
import math

import sets_school as K
from sets import Batch, mat, emit_mat, plane, cutaway, _noise_mat


def build(rng, lk):
    X0, X1, Y0, Y1, H = -16.0, 16.0, -12.0, 10.0, 11.0
    floor = _noise_mat("mb_floor", "#b07a45", "#9a6535", scale=6.0, rough=0.55, bump=0.08, detail=2)
    plane("mb_floor", X0 - 30, Y0 - 30, X1 + 30, Y1 + 30, 0.0, floor)
    wall, low = mat("mb_wall", "#bcd6e8", 0.85), mat("mb_low", "#eef4f8", 0.7)
    trim = mat("mb_trim", "#ffffff", 0.5)

    def wall_group(name, center, size, p, n, extra=None):
        B = Batch(name)
        cx, cy = center
        B.box((cx, cy, 1.6), (size[0], size[1], 3.2), low)
        B.box((cx, cy, 3.2 + (H - 3.2) / 2), (size[0], size[1], H - 3.2), wall)
        if extra:
            extra(B)
        cutaway(B.build(), p, n)

    def back(B):
        sky = emit_mat("mb_sky", "#ffe3b3", 1.8)
        B.box((-6.0, Y0 + 0.3, 6.6), (6.4, 0.2, 5.2), trim)
        B.box((-6.0, Y0 + 0.42, 6.6), (5.8, 0.1, 4.6), sky)
        B.box((-6.0, Y0 + 0.5, 6.6), (0.18, 0.1, 4.6), trim)
        B.box((-6.0, Y0 + 0.5, 6.6), (5.8, 0.1, 0.18), trim)
        curtain = mat("mb_curtain", "#1f8a8c", 0.8)
        for x in (-9.6, -2.4):
            B.box((x, Y0 + 0.55, 6.4), (1.3, 0.35, 5.6), curtain)
        B.box((-6.0, Y0 + 0.55, 9.5), (8.6, 0.25, 0.25), mat("mb_rod", "#8a5a33", 0.5))
        # calendar stuck on day 1
        B.box((-1.2, Y0 + 0.35, 6.8), (3.2, 0.15, 3.8), mat("mb_cal", "#ffffff", 0.6))
        B.box((-1.2, Y0 + 0.42, 8.35), (3.2, 0.1, 0.7), mat("mb_calred", "#c0392b", 0.6))
        # picture frames
        for x, c in ((6.5, "#f4b400"), (9.5, "#7cb342")):
            B.box((x, Y0 + 0.35, 7.6), (2.2, 0.15, 2.8), mat("mb_frame", "#6e3b1f", 0.5))
            B.box((x, Y0 + 0.44, 7.6), (1.8, 0.08, 2.4), mat("mb_art" + c[1:], c, 0.7))
        # wall of old notes, screen-right (twist reveal)
        paper = mat("mb_paper", "#fffdf2", 0.9)
        for i in range(28):
            x = 3.0 + (i % 7) * 1.35
            z = 3.4 + (i // 7) * 1.15
            B.box((x, Y0 + 0.4, z), (1.15, 0.06, 0.9), paper, yaw=rng.uniform(-7, 7))

    wall_group("mb_back", (0, Y0 - 0.25), (X1 - X0, 0.5), (0, Y0, 0), (0, 1, 0), back)
    wall_group("mb_front", (0, Y1 + 0.25), (X1 - X0, 0.5), (0, Y1, 0), (0, -1, 0))
    wall_group("mb_left", (X0 - 0.25, (Y0 + Y1) / 2), (0.5, Y1 - Y0), (X0, 0, 0), (1, 0, 0))
    wall_group("mb_right", (X1 + 0.25, (Y0 + Y1) / 2), (0.5, Y1 - Y0), (X1, 0, 0), (-1, 0, 0))
    K.text("1", (-1.2, Y0 + 0.55, 6.2), 2.4, "#c0392b")

    ceil = Batch("mb_ceiling")
    ceil.box((0, (Y0 + Y1) / 2, H + 0.3), (X1 - X0 + 2, Y1 - Y0 + 2, 0.6), mat("mb_ceiling", "#f4f7f9", 0.9))
    ceil.build()
    B = Batch("mb_room")
    rug = _noise_mat("mb_rug", "#1f8a8c", "#177173", scale=10.0, rough=0.95, detail=2)
    B.box((0.5, -0.5, 0.06), (15.0, 8.0, 0.12), rug)
    B.box((0.5, -0.5, 0.13), (13.6, 6.6, 0.04), mat("mb_rug_in", "#f2e3c6", 0.95))
    wood = mat("mb_wood", "#7a4a26", 0.55)
    # bed, screen-left, headboard to the back wall
    B.box((-7.0, -11.2, 2.6), (7.0, 0.6, 5.2), wood)
    B.box((-7.0, -7.0, 1.1), (6.8, 8.6, 2.2), wood)
    B.box((-7.0, -7.0, 2.65), (6.2, 8.2, 0.9), mat("mb_mattress", "#ffffff", 0.85))
    B.box((-7.0, -5.6, 3.25), (6.4, 5.4, 0.55), mat("mb_blanket", "#1f8a8c", 0.9))
    B.box((-7.0, -5.6, 3.56), (6.4, 1.1, 0.1), mat("mb_blanket_stripe", "#f4b400", 0.9))
    B.box((-7.0, -10.2, 3.35), (4.6, 2.0, 0.7), mat("mb_pillow", "#fff6e8", 0.9))
    paper = mat("mb_note", "#fffdf2", 0.9)
    for i in range(14):  # notes spilling from under the bed
        x = -10.0 + i * 0.48 + rng.uniform(-0.15, 0.15)
        B.box((x, -2.45 + rng.uniform(-0.3, 0.25), 0.09), (1.25, 1.7, 0.05), paper,
              yaw=rng.uniform(-28, 28))
    for i in range(22):  # old notes scattered across the back floor
        x = rng.uniform(2.0, 14.0)
        y = rng.uniform(-10.5, -4.5)
        B.box((x, y, 0.08), (1.25, 1.7, 0.05), paper, yaw=rng.uniform(-40, 40))
    # nightstand + lamp + alarm clock
    B.box((-12.6, -10.4, 1.5), (2.6, 2.2, 3.0), wood)
    B.box((-12.6, -10.4, 3.6), (0.35, 0.35, 1.2), mat("mb_lampstem", "#444444", 0.4))
    B.cone((-12.6, -10.4, 4.1), 1.05, 0.65, 1.1, emit_mat("mb_lampshade", "#ffd9a0", 2.2), sides=12)
    B.box((-11.6, -9.6, 3.35), (1.1, 0.5, 0.75), mat("mb_clock", "#c0392b", 0.5))
    # wardrobe, screen-right
    B.box((14.2, -7.0, 4.6), (3.2, 5.6, 9.2), mat("mb_wardrobe", "#5d7d95", 0.65))
    B.box((12.55, -7.0, 4.6), (0.12, 0.18, 8.4), mat("mb_ward_line", "#476276", 0.65))
    for y in (-8.2, -5.8):
        B.cone((12.5, y, 4.4), 0.22, 0.22, 0.45, mat("mb_knob", "#d4a017", 0.35), sides=10)
    # desk + chair + papers, back centre-right
    B.box((8.5, -10.2, 2.9), (5.6, 2.2, 0.35), wood)
    for x in (6.0, 11.0):
        B.box((x, -10.2, 1.4), (0.45, 2.0, 2.8), wood)
    B.box((8.5, -10.1, 3.16), (2.4, 1.6, 0.06), paper, yaw=8)
    B.box((10.3, -10.4, 3.45), (0.8, 0.8, 0.7), mat("mb_mug", "#e2711d", 0.5))
    B.box((8.5, -8.3, 1.7), (2.0, 1.9, 0.3), wood)
    B.box((8.5, -7.5, 3.1), (2.0, 0.3, 3.0), wood)
    # bookshelf, left wall
    B.box((-14.9, -2.0, 4.2), (1.7, 6.4, 8.4), wood)
    cols = ("#c0392b", "#2471a3", "#7cb342", "#f4b400", "#8e44ad", "#e2711d")
    for s in range(4):
        z = 1.6 + s * 1.9
        B.box((-14.0, -2.0, z), (0.25, 5.8, 0.22), wood)
        for i in range(7):
            B.box((-14.05, -4.4 + i * 0.72, z + 0.72), (0.55, 0.5, 1.25),
                  mat("mb_book%d" % (i % 6), cols[(i + s) % 6], 0.75))
    B.build()
