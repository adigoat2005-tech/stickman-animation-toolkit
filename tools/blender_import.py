"""Import the toolkit's resolved joint JSON as animated Blender objects.
Use: blender -b -t 2 --python tools/blender_import.py -- out/punch.json out/punch.blend
The scene is a NEW editable visualization, not the original demo or a skeletal rig.
"""
import bpy, json, math, pathlib, sys
from mathutils import Vector

def import_clip(source, destination):
    payload = json.loads(pathlib.Path(source).read_text(encoding="utf-8"))
    if payload.get("schemaVersion") != 1 or payload.get("coordinates") != "x-right-y-down":
        raise ValueError("Unsupported toolkit schema")
    fps = payload["fps"]
    frames = payload["frames"]
    if type(fps) is not int or not 1 <= fps <= 120 or not 2 <= len(frames) <= 36001:
        raise ValueError("Invalid clip FPS/frame count")
    required = {"hip","neck","head","leftElbow","leftHand","rightElbow","rightHand","leftKnee","leftFoot","rightKnee","rightFoot"}
    bones = [("hip","neck"),("neck","leftElbow"),("leftElbow","leftHand"),("neck","rightElbow"),("rightElbow","rightHand"),("hip","leftKnee"),("leftKnee","leftFoot"),("hip","rightKnee"),("rightKnee","rightFoot")]
    prev = -1
    for fr in frames:
        tm=fr["time"]
        if not isinstance(tm,(int,float)) or not math.isfinite(tm) or tm <= prev or tm > 36000:
            raise ValueError("Invalid frame time")
        prev=tm
        if set(fr["joints"]) != required:
            raise ValueError("Unrecognized joints")
        for pt in fr["joints"].values():
            if len(pt)!=2 or any(not isinstance(v,(int,float)) or not math.isfinite(v) or abs(v)>1000000 for v in pt):
                raise ValueError("Invalid joint coordinates")
    radius=payload["rig"]["headRadius"]
    if not isinstance(radius,(int,float)) or not math.isfinite(radius) or not 0<radius<=1000:
        raise ValueError("Invalid radius")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=fps
    scene.frame_start=1
    scene.frame_end=1+math.ceil(frames[-1]["time"]*fps)
    mat=bpy.data.materials.new("MotionLab Teal")
    mat.diffuse_color=(0.07,0.72,0.52,1)
    def vec(pt): return Vector((pt[0]/100,0,-pt[1]/100))
    parts={}
    for a,b in bones:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.025, depth=1)
        ob=bpy.context.object
        ob.name=f"{a}_{b}"
        ob.data.materials.append(mat)
        ob.rotation_mode='QUATERNION'
        parts[(a,b)]=ob
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12,radius=radius/100)
    head=bpy.context.object
    head.name="head"
    head.data.materials.append(mat)
    for fr in frames:
        frame=1+fr["time"]*fps
        joints=fr["joints"]
        for (a,b),ob in parts.items():
            start,end=vec(joints[a]),vec(joints[b])
            delta=end-start
            ob.location=(start+end)/2
            ob.rotation_quaternion=delta.to_track_quat('Z','Y')
            ob.scale=(1,1,delta.length)
            for prop in ("location","rotation_quaternion","scale"):ob.keyframe_insert(data_path=prop,frame=frame)
        head.location=vec(joints["head"])
        head.keyframe_insert(data_path="location",frame=frame)
    # Keyframes represent samples; linear interpolation avoids overshoot.
    for ob in [*parts.values(),head]:
        action=ob.animation_data.action
        for curve in getattr(action,"fcurves",[]):
            for key in curve.keyframe_points:key.interpolation='LINEAR'
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(destination).resolve()))
    print(f"Imported {len(frames)} samples into {len(parts)+1} animated objects")

if __name__=="__main__":
    args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    if len(args)!=2: raise SystemExit("Expected source JSON and destination .blend")
    import_clip(*args)
