"""memory_hall: dim hallway with the basement door for the lost-memory episode.

Dark basement door with a glowing gap underneath on the back wall, stairs
dropping into blackness beside it, tilted pictures, stacked boxes and a wall
lamp. Indoor cutaway walls.
"""
import math

import sets_school as K
from sets import Batch, mat, emit_mat, plane, cutaway, _noise_mat


def build(rng, lk):
    X0, X1, Y0, Y1, H = -15.0, 15.0, -11.0, 10.0, 10.5
    floor = _noise_mat("mh_floor", "#7d5636", "#68452a", scale=6.0, rough=0.6, bump=0.08, detail=2)
    plane("mh_floor", X0 - 30, Y0 - 30, X1 + 30, Y1 + 30, 0.0, floor)
    wall, low = mat("mh_wall", "#8fa3ad", 0.85), mat("mh_low", "#5d707c", 0.7)

    def wall_group(name, center, size, p, n, extra=None):
        B = Batch(name)
        cx, cy = center
        B.box((cx, cy, 1.6), (size[0], size[1], 3.2), low)
        B.box((cx, cy, 3.2 + (H - 3.2) / 2), (size[0], size[1], H - 3.2), wall)
        if extra:
            extra(B)
        cutaway(B.build(), p, n)

    def back(B):
        # tilted picture frames
        for x, z, yaw, c in ((-10.5, 6.6, 6, "#7a8b99"), (-7.2, 7.3, -9, "#99a8b3"), (8.6, 6.9, 11, "#7a8b99")):
            B.box((x, Y0 + 0.35, z), (2.4, 0.15, 3.0), mat("mh_frame", "#4a3520", 0.55), yaw=yaw)
            B.box((x, Y0 + 0.44, z), (2.0, 0.08, 2.6), mat("mh_art" + c[1:], c, 0.8), yaw=yaw)
        # cobweb in the top corner
        web = mat("mh_web", "#e8ecee", 0.95)
        for i in range(5):
            B.box((13.4 - i * 0.55, Y0 + 0.5, 9.9 - i * 0.42), (2.6 - i * 0.3, 0.05, 0.07), web,
                  yaw=-24 + i * 9)

    wall_group("mh_back", (0, Y0 - 0.25), (X1 - X0, 0.5), (0, Y0, 0), (0, 1, 0), back)
    wall_group("mh_front", (0, Y1 + 0.25), (X1 - X0, 0.5), (0, Y1, 0), (0, -1, 0))
    wall_group("mh_left", (X0 - 0.25, (Y0 + Y1) / 2), (0.5, Y1 - Y0), (X0, 0, 0), (1, 0, 0))
    wall_group("mh_right", (X1 + 0.25, (Y0 + Y1) / 2), (0.5, Y1 - Y0), (X1, 0, 0), (-1, 0, 0))

    ceil = Batch("mh_ceiling")
    ceil.box((0, (Y0 + Y1) / 2, H + 0.3), (X1 - X0 + 2, Y1 - Y0 + 2, 0.6), mat("mh_ceiling", "#6d7f8a", 0.9))
    ceil.build()
    B = Batch("mh_hall")
    B.box((0, -1.0, 0.06), (6.4, 13.0, 0.12), mat("mh_runner", "#8c2f2f", 0.95))
    B.box((0, -1.0, 0.13), (5.2, 12.0, 0.04), mat("mh_runner_in", "#a8433a", 0.95))
    # basement door, back wall centre-left
    frame = mat("mh_doorframe", "#3d2c1c", 0.6)
    door = mat("mh_door", "#4e3822", 0.65)
    B.box((-2.5, Y0 + 0.45, 4.4), (5.6, 0.5, 8.8), frame)
    B.box((-2.5, Y0 + 0.62, 4.25), (4.7, 0.3, 8.1), door)
    for z in (2.2, 6.1):
        B.box((-2.5, Y0 + 0.8, z), (3.5, 0.12, 3.1), mat("mh_panel", "#42301e", 0.65))
    B.cone((-0.65, Y0 + 0.95, 4.1), 0.3, 0.3, 0.5, mat("mh_knob", "#d4a017", 0.3), sides=12)
    B.box((-2.5, Y0 + 0.85, 0.16), (4.7, 0.1, 0.3), emit_mat("mh_doorlight", "#ffb347", 3.2))
    B.box((-2.5, Y0 + 0.5, 9.35), (5.2, 0.22, 1.05), mat("mh_signplate", "#22282e", 0.6))
    # stairs dropping into darkness, right of the door
    B.box((3.6, Y0 + 0.4, 4.4), (5.0, 0.45, 8.8), mat("mh_stairdark", "#0d1013", 0.95))
    for i in range(5):
        B.box((3.6, Y0 + 0.75 + i * 0.12, 0.55 + i * 0.62), (4.2, 0.85, 0.5),
              mat("mh_step", "#5d4630", 0.75))
    B.box((1.25, Y0 + 1.1, 3.4), (0.28, 0.28, 5.6), mat("mh_rail", "#3d2c1c", 0.6), yaw=0)
    # wall lamp, left
    B.box((-12.8, Y0 + 0.7, 7.2), (0.5, 0.9, 0.5), mat("mh_lampbase", "#2f3b45", 0.5))
    B.cone((-12.8, Y0 + 1.15, 7.35), 0.95, 0.55, 1.05, emit_mat("mh_lamp", "#ffd9a0", 2.4), sides=12)
    # stacked storage boxes, right
    card = mat("mh_cardboard", "#b98d5a", 0.85)
    tape = mat("mh_tape", "#8a6a42", 0.85)
    for (x, y, z, s, yaw) in ((11.5, -8.6, 1.6, 3.2, 4), (11.3, -8.5, 4.55, 2.7, -7),
                              (8.2, -9.0, 1.25, 2.5, 12), (12.6, -5.6, 1.1, 2.2, -14)):
        B.box((x, y, z), (s, s * 0.9, s * 0.95), card, yaw=yaw)
        B.box((x, y, z + s * 0.49), (s * 1.01, 0.55, 0.08), tape, yaw=yaw)
    # broom leaning by the door
    B.cone((-6.6, Y0 + 1.0, 0.0), 0.75, 0.3, 1.7, mat("mh_broomhead", "#d9b36a", 0.95), sides=9)
    B.box((-6.45, Y0 + 0.85, 3.9), (0.24, 0.24, 4.6), mat("mh_broomstick", "#8a5a33", 0.7), yaw=6)
    B.build()
    K.text("BASEMENT", (-2.5, Y0 + 0.68, 9.35), 0.78, "#ffb347", emit=1.2)
