"""sunny_street: Yunjing Town 01 replica asset street for ep01 gold_bricks (metadata in sunny_street.json).

Cafe / burger shop / central bank along the back street, the four replica
characters on the sidewalk, supercar on the road. Assets come from
cross_bridge.py (same dir, on sys.path); they are metre-scale facing -Y, so
scale=2.2 (buildings/car) and 2.5 (characters) convert to studs and rot_z=pi turns fronts toward the default
camera on the +y side. Actors act on the sidewalk around the origin.
"""
import math

import cross_bridge as CB
from sets import Batch, mat

S = 2.2   # buildings/car metres -> studs
SC = 2.5  # characters: slightly larger so they match engine actor height


def build(rng, lk):
    B = Batch("sunny_ground")
    grass = mat("sa_grass", "#58b368", 0.95)
    walk = mat("sa_walk", "#cfd4d8", 0.9)
    road = mat("sa_road", "#3c4148", 0.95)
    curb = mat("sa_curb", "#9aa1a8", 0.9)
    dash = mat("sa_dash", "#f7d154", 0.8)
    B.box((0.0, -6.0, -0.26), (220.0, 90.0, 0.5), grass)          # base lawn, top z=-0.01
    B.box((0.0, -5.5, 0.0), (150.0, 13.0, 0.12), walk)           # sidewalk y -12..1
    B.box((0.0, 1.35, 0.02), (150.0, 0.7, 0.16), curb)           # curb
    B.box((0.0, 8.5, -0.02), (150.0, 13.6, 0.1), road)           # road y 1.7..15.3
    for x in range(-66, 67, 12):
        B.box((float(x), 8.5, 0.04), (5.0, 0.45, 0.03), dash)    # centre dashes
    trunk = mat("sa_trunk", "#7a4a2b", 0.9)
    leaf = mat("sa_leaf", "#2f9e44", 0.9)
    for x in (-38.0, -13.5, 13.5, 38.0):                         # street trees
        B.box((x, -10.5, 2.2), (0.7, 0.7, 4.4), trunk)
        B.cone((x, -10.5, 4.2), 3.4, 2.2, 3.2, leaf, sides=9)
        B.cone((x, -10.5, 6.6), 2.3, 0.4, 3.0, leaf, sides=9)
    pole = mat("sa_pole", "#2f3b46", 0.6)
    bulb = mat("sa_bulb", "#fff3c4", 0.4)
    for x in (-34.0, 34.0):                                      # lamps on the curb (off-centre: no pole bisecting the burger shop / wide shot)
        B.box((x, 0.6, 4.5), (0.35, 0.35, 9.0), pole)
        B.box((x, 0.6, 9.2), (1.1, 1.1, 0.7), bulb)
    B.build()

    # buildings along the back of the sidewalk, fronts toward +y (camera side)
    CB.spawn_asset("yunjing_cafe", loc=(-25.0, -17.5, 0.06), rot_z=math.pi, scale=S)
    CB.spawn_asset("yunjing_burger_shop", loc=(0.0, -17.5, 0.06), rot_z=math.pi, scale=S)
    CB.spawn_asset("yunjing_central_bank", loc=(24.0, -18.5, 0.06), rot_z=math.pi, scale=S)
    # replica characters standing on the sidewalk, facing the camera
    CB.spawn_asset("larp_blue_star_hero", loc=(-16.0, -6.5, 0.06), rot_z=math.pi - 0.14, scale=SC)
    CB.spawn_asset("tony_musk_mayor", loc=(-11.0, -7.0, 0.06), rot_z=math.pi + 0.10, scale=SC)
    CB.spawn_asset("orange_prisoner", loc=(11.0, -7.0, 0.06), rot_z=math.pi - 0.10, scale=SC)
    CB.spawn_asset("smalltown_sheriff", loc=(17.5, -6.5, 0.06), rot_z=math.pi + 0.14, scale=SC)
    # supercar parked on the road, nose toward -x
    CB.spawn_asset("supercar_lamborghini", loc=(23.5, 7.0, 0.03), rot_z=-math.pi / 2, scale=S)
