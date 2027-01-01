# 《扎啤小镇规则》Blender clip

Owen locked FBX model cast (remy/mayor/gary, rigid parts, no skeleton)
ported to Blender EEVEE. `render_blender.py` builds set + characters +
keyframed animation (gait phase from travelled distance, no foot sliding;
centre aisle kept clear of tables/barrels). Assets: model GLB, clothing
textures and hair GLBs exported from the locked cast, expression decals,
scene textures, caption overlays, narration/SFX/music mix.
Workflow: `.github/workflows/zha-pi-town.yml` (stills QC / parallel render + join).
