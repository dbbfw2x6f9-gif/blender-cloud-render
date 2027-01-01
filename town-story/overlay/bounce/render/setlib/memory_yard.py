"""memory_yard: two front yards and a picket fence for the lost-memory episode.

Eli's cream house on screen-left, the neighbour's grey-blue house on
screen-right, a white picket fence between the yards, mailbox, tree, bushes
and flowers. Outdoor, day look.
"""
import math

from sets import Batch, mat, emit_mat, plane, _noise_mat


def _house(B, cx, wall_c, roof_c, door_c, lit):
    wall = mat("my_wall" + wall_c[1:], wall_c, 0.8)
    roof = mat("my_roof" + roof_c[1:], roof_c, 0.7)
    B.box((cx, -11.5, 4.6), (14.0, 1.2, 9.2), wall)
    for i in range(4):  # stepped roof
        B.box((cx, -11.5, 9.6 + i * 0.95), (15.2 - i * 2.6, 2.6 - i * 0.25, 0.95), roof)
    B.box((cx - 3.4, -10.8, 3.1), (2.8, 0.35, 6.2), mat("my_door" + door_c[1:], door_c, 0.55))
    B.cone((cx - 2.35, -10.55, 3.0), 0.2, 0.2, 0.4, mat("my_knob", "#d4a017", 0.35), sides=10)
    B.box((cx - 3.4, -10.2, 0.35), (3.6, 1.6, 0.7), mat("my_step", "#b9b3a8", 0.8))
    win = emit_mat("my_win_lit", "#ffd9a0", 1.5) if lit else mat("my_win_dark", "#2c3e50", 0.25)
    trim = mat("my_trim", "#ffffff", 0.55)
    for x in (cx + 2.6, cx + 5.6):
        B.box((x, -10.85, 5.6), (2.5, 0.25, 3.2), trim)
        B.box((x, -10.72, 5.6), (2.1, 0.12, 2.8), win)
        B.box((x, -10.65, 5.6), (0.15, 0.08, 2.8), trim)
    B.box((cx + 4.1, -10.85, 8.0), (2.0, 0.25, 1.8), trim)
    B.box((cx + 4.1, -10.72, 8.0), (1.6, 0.12, 1.4), win)


def build(rng, lk):
    grass = _noise_mat("my_grass", "#58a447", "#478a38", scale=14.0, rough=0.95, detail=3)
    plane("my_grass", -70, -40, 70, 45, 0.0, grass)
    B = Batch("my_yard")
    walk = _noise_mat("my_walk", "#c9c4b8", "#b5afa2", scale=10.0, rough=0.85, detail=2)
    B.box((0, 4.6, 0.07), (64.0, 4.6, 0.14), walk)                    # sidewalk
    B.box((-12.4, -4.0, 0.06), (3.2, 13.0, 0.12), walk)               # path to Eli's door
    B.box((5.6, -4.0, 0.06), (3.2, 13.0, 0.12), walk)                 # path to neighbour's door
    _house(B, -9.0, "#f6e7c8", "#b5542f", "#1f8a8c", True)
    _house(B, 9.0, "#93a7b8", "#46586a", "#333a45", False)
    # picket fence across the back of the stage, gap at the paths
    picket = mat("my_picket", "#ffffff", 0.7)
    for x in [i * 1.35 for i in range(-16, 17)]:
        if abs(x + 12.4) < 2.2 or abs(x - 5.6) < 2.2:
            continue
        B.box((x, -4.6, 1.55), (0.72, 0.22, 3.1), picket)
        B.cone((x, -4.6, 3.1), 0.42, 0.02, 0.55, picket, sides=4, rot=math.pi / 4)
    B.box((-15.5, -4.72, 2.2), (11.0, 0.16, 0.4), picket)
    B.box((-3.4, -4.72, 2.2), (12.4, 0.16, 0.4), picket)
    B.box((13.8, -4.72, 2.2), (13.0, 0.16, 0.4), picket)
    # mailbox by the sidewalk
    B.box((1.8, 1.6, 1.5), (0.35, 0.35, 3.0), mat("my_post", "#6e4a2a", 0.7))
    B.box((1.8, 1.6, 3.35), (1.7, 2.3, 1.15), mat("my_mailbox", "#c0392b", 0.5))
    B.box((2.75, 1.6, 3.9), (0.18, 0.9, 0.7), mat("my_flag", "#f4b400", 0.5))
    # tree, bushes, flowers, lamppost
    B.cone((-17.5, -6.5, 0.0), 0.85, 0.55, 5.4, mat("my_trunk", "#6e4a2a", 0.85), sides=8)
    leaf = mat("my_leaf", "#3f7d33", 0.9)
    for (x, y, z, r) in ((-17.5, -6.5, 5.2, 3.4), (-19.2, -6.0, 6.8, 2.5), (-15.9, -7.0, 7.0, 2.6),
                         (-17.5, -6.5, 8.4, 2.2)):
        B.cone((x, y, z), r, r * 0.55, r * 1.15, leaf, sides=9)
    bush = mat("my_bush", "#4c8a3f", 0.9)
    for x in (-19.5, -6.0, -1.0, 11.5, 17.0, 20.5):
        B.cone((x, -5.6, 0.0), 1.5, 0.85, 1.9, bush, sides=9)
    cols = ("#e85d75", "#f4b400", "#ffffff", "#b388eb")
    for i in range(26):
        x = rng.uniform(-21, 21)
        if abs(x + 12.4) < 2.0 or abs(x - 5.6) < 2.0:
            continue
        B.cone((x, rng.uniform(-3.6, -2.9), 0.0), 0.3, 0.16, 0.85,
               mat("my_flower%d" % (i % 4), cols[i % 4], 0.8), sides=7)
    B.cone((15.5, 2.2, 0.0), 0.32, 0.24, 7.6, mat("my_lamppost", "#2f3b45", 0.5), sides=10)
    B.cone((15.5, 2.2, 7.6), 0.85, 0.3, 1.0, emit_mat("my_lamp", "#fff2cc", 1.6), sides=10)
    B.build()
