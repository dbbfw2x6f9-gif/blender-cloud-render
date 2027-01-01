"""Create 12 new cast members by cloning baked Roblox R6 avatars and recolouring them.

new_character.py needs a local Roblox install (compositing meshes), which this Linux
sandbox does not have. The 33 bundled characters are already baked
(assets/avatars_classic/<name>/avatar.json + body.png atlas + face.png + acc textures),
so a new character with identical construction is: clone a donor's baked folder,
recolour the shirt/pants/skin regions of the atlas (regions found from the parts' UVs),
swap the face decal, optionally transplant another character's accessory geometry +
texture, and write the spec JSON. The result is a real cast member usable in episodes.
"""
import colorsys
import copy
import json
import os
import shutil

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPECS = os.path.join(ROOT, "avatars_classic")
BUILT = os.path.join(ROOT, "assets", "avatars_classic")
FACES = os.path.join(ROOT, "assets", "generated", "faces_classic")

# name, role, base donor, shirt target, pants target, skin hex, face, accessory donor, height
# target = (hue_degrees or None, saturation_scale, value_scale_or_None)
NEW = [
    ("coach",     "the gym coach",      "dad",       (0,   1.3, 0.68), (None, 0.25, 0.35), "#A0704B", "grin",    "ben",       1.15),
    ("baker",     "the baker",          "lunchlady", (45,  0.30, 1.05), (25,  0.8, 0.55),  "#F5CDB0", "happy",   "grandma",   1.10),
    ("nurse",     "the nurse",          "doctor",    (165, 0.85, 1.0),  (None, 0.12, 1.15), "#E0AC86", "happy",   "mia",       1.10),
    ("librarian", "the librarian",      "teacher",   (275, 0.8, 0.9),   (None, 0.2, 0.45),  "#F5CDB0", "neutral", "tess",      1.10),
    ("farmer",    "the farmer",         "dad_rain",  (130, 0.9, 0.9),   (215, 0.9, 0.8),   "#E0AC86", "grin",    "dad_rain",  1.15),
    ("scientist", "the scientist",      "doctor",    (None, 0.12, 1.2), (None, 0.2, 0.6),  "#F5CDB0", "smug",    "teacher",   1.20),
    ("barber",    "the barber",         "pizza_guy", (None, 0.3, 0.3),  (25,  0.8, 0.5),   "#A0704B", "grin",    "pizza_guy", 1.15),
    ("gardener",  "the gardener",       "mom",       (130, 0.85, 0.95), (45,  0.45, 0.75), "#EDBE98", "happy",   "lily",      1.10),
    ("artist",    "the artist kid",     "zoe",       (320, 0.9, 1.0),   (275, 0.85, 0.8),  "#F5CDB0", "happy",   "dex",       1.00),
    ("musician",  "the musician kid",   "kai",       (275, 0.9, 0.95),  (None, 0.25, 0.3), "#6B4430", "grin",    "milo",      1.00),
    ("lifeguard", "the lifeguard kid",  "ben",       (0,   1.0, 1.05),  (230, 0.9, 0.7),   "#E0AC86", "grin",    "jax",       1.00),
    ("skater",    "the skater kid",     "remy",      (175, 0.9, 0.95),  (None, 0.25, 0.3), "#8D5A3B", "smug",    "red",       1.00),
    ("eli",       "the boy who forgets", "theo",      (175, 0.9, 1.0),  (215, 0.75, 0.9),  "#F5CDB0", "neutral", "ben",       1.00),
    ("neighbor",  "the neighbour",       "dad",       (25,  0.7, 0.6),  (None, 0.25, 0.35), "#E0AC86", "sus",     "gary",      1.15),
    ("old_eli",   "Eli many years on",   "gary",      (175, 0.4, 0.8),  (215, 0.4, 0.7),   "#EDBE98", "sad",     "gary",      1.05),
]


def hex_rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def uv_mask(part, W, H):
    m = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(m)
    uvs, faces = part["uvs"], part["faces"]
    for f in faces:
        dr.polygon([(uvs[i][0] * W, uvs[i][1] * H) for i in f], fill=255)
    return np.array(m.filter(ImageFilter.MaxFilter(15))) > 0  # dilate ~7px for bleed


def recolour(img, mask, target, skin_rgb):
    """Hue-shift masked, non-skin pixels toward target (hue_deg, sat_scale, val_scale)."""
    arr = np.array(img).astype(np.float64)
    rgb = arr[:, :, :3]
    skin_dist = np.sqrt(((rgb - np.array(skin_rgb)) ** 2).sum(axis=2))
    sel = mask & (skin_dist > 45)
    if not sel.any():
        return img
    px = rgb[sel] / 255.0
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in px])
    sat = hsv[:, 1] > 0.18
    hue_deg, sat_scale, val_scale = target
    if hue_deg is not None and sat.any():
        # circular median of the donor's dominant hue
        angs = np.radians(hsv[sat, 0] * 360.0)
        dom = np.degrees(np.arctan2(np.median(np.sin(angs)), np.median(np.cos(angs)))) % 360.0
        hsv[:, 0] = ((hsv[:, 0] * 360.0 + (hue_deg - dom)) % 360.0) / 360.0
    hsv[:, 1] = np.clip(hsv[:, 1] * sat_scale, 0, 1)
    if hue_deg is not None and np.median(hsv[:, 1]) < 0.25:
        # donor cloth is grey/white (e.g. dad's grey shirt, teacher's white shirt):
        # rotating hue would keep its warm/cool shading split and land magenta, so
        # set the hue outright and give it real saturation
        hsv[:, 0] = hue_deg / 360.0
        hsv[:, 1] = np.clip(np.maximum(hsv[:, 1], 0.55 * sat_scale), 0, 1)
    hsv[:, 2] = np.clip(hsv[:, 2] * val_scale, 0, 1)
    out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv]) * 255.0
    rgb[sel] = out
    arr[:, :, :3] = rgb
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def reskin(img, donor_skin, new_skin):
    """Replace flat skin-coloured pixels with the new skin tone, keeping shading ratio."""
    arr = np.array(img).astype(np.float64)
    rgb = arr[:, :, :3]
    d = np.array(donor_skin, dtype=np.float64)
    dist = np.sqrt(((rgb - d) ** 2).sum(axis=2))
    sel = dist < 55
    if not sel.any():
        return img
    lum_old = max(1.0, d @ [0.299, 0.587, 0.114])
    ratio = (rgb[sel] @ [0.299, 0.587, 0.114]) / lum_old
    rgb[sel] = np.clip(np.array(new_skin, dtype=np.float64)[None, :] * ratio[:, None], 0, 255)
    arr[:, :, :3] = rgb
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def make(name, role, base, shirt_t, pants_t, skin_hex, face, acc_from, height):
    spec_base = json.load(open(os.path.join(SPECS, base + ".json"), encoding="utf8"))
    donor_skin = hex_rgb(spec_base["body_colors"]["head"])
    new_skin = hex_rgb(skin_hex)

    src = os.path.join(BUILT, base)
    dst = os.path.join(BUILT, name)
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    shutil.copytree(src, dst)

    avatar = json.load(open(os.path.join(dst, "avatar.json"), encoding="utf8"))
    avatar["name"] = name
    avatar["height"] = height
    avatar["parts"]["Head"]["color"] = [c / 255.0 for c in new_skin]

    # accessory transplant (same R6 anchor space for every character)
    if acc_from and acc_from != base:
        for old in avatar.get("accessories", []):
            p = os.path.join(dst, old["texture"])
            if os.path.exists(p):
                os.remove(p)
        acc_src = json.load(open(os.path.join(BUILT, acc_from, "avatar.json"), encoding="utf8"))
        avatar["accessories"] = copy.deepcopy(acc_src.get("accessories", []))
        for acc in avatar["accessories"]:
            shutil.copy(os.path.join(BUILT, acc_from, acc["texture"]),
                        os.path.join(dst, acc["texture"]))
    json.dump(avatar, open(os.path.join(dst, "avatar.json"), "w", encoding="utf8"))

    # atlas recolour
    body = Image.open(os.path.join(dst, "body.png")).convert("RGBA")
    W, H = body.size
    parts = avatar["parts"]
    shirt_mask = np.zeros((H, W), bool)
    for p in ("Torso", "Left Arm", "Right Arm"):
        shirt_mask |= uv_mask(parts[p], W, H)
    pants_mask = np.zeros((H, W), bool)
    for p in ("Left Leg", "Right Leg"):
        pants_mask |= uv_mask(parts[p], W, H)
    body = recolour(body, shirt_mask, shirt_t, donor_skin)
    body = recolour(body, pants_mask, pants_t, donor_skin)
    body = reskin(body, donor_skin, new_skin)
    body.save(os.path.join(dst, "body.png"))

    # face decal swap
    shutil.copy(os.path.join(FACES, face + ".png"), os.path.join(dst, "face.png"))

    # spec JSON (what make_video.py cast and new_character.py read)
    acc_ids = [a["id"] for a in avatar.get("accessories", [])]
    spec = dict(name=name, role=role, height=height,
                body_colors={p: skin_hex for p in
                             ("head", "torso", "left_arm", "right_arm", "left_leg", "right_leg")},
                face="assets/generated/faces_classic/%s.png" % face,
                accessories=acc_ids, shirt=spec_base.get("shirt"), pants=spec_base.get("pants"))
    json.dump(spec, open(os.path.join(SPECS, name + ".json"), "w", encoding="utf8"), indent=2)
    print("made %-10s base=%-10s acc_from=%-10s h=%.2f" % (name, base, acc_from, height))


if __name__ == "__main__":
    for row in NEW:
        make(*row)
    print("done:", len(NEW), "new characters")
