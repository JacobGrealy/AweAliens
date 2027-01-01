# Idle animations play scrambled — root cause found

**Status:** FIXED (same day). `last_digits()` patched in
`batch_game_clips.py`; all 10 sheets re-packed by
`scripts/repack_anim_sheets.py` from the correctly-named posted frames;
hash verification reports `cell i -> frame i` for all 10 (tinhead's
`dup_cells` is the documented 122/123 identical-pixel quirk); review
montages regenerated in true order; game rebuilt (bundle `index-BI8soJDq.js`).
Diagnosis below left intact as written.
**Scope:** all 10 `public/sprites/anim_*.png` sheets currently shipped in the repo.
**Cost to fix:** CPU only, ~15 s total. No re-render, no GPU, no re-quantise.

---

## Symptom

In game, the idle animations are jerky, appear to run too fast, never read as a
coherent cycle, and look "cut off" — the character jumps between unrelated poses
instead of breathing/blinking smoothly.

## What is NOT the cause

| Suspect | Verdict |
|---|---|
| Game code / Phaser `spritesheet` load | Fine — `frameWidth/frameHeight: 128` matches the sheet, frame count clamp `min(frameTotal, json.frames.length)` = 124 is correct |
| Frame rate | Fine — every mp4 is **124 frames @ 24.0 fps, 5.167 s**; the game plays 124 frames at `frameRate: 24` (exact match) |
| Frame count / grid geometry | Fine — 16 columns × 8 rows of 128 px = 2048×1024, 124 cells used, manifest `frames` list is consistent row-major |
| Retro post / quantise / keying | Fine — the posted frames are correct images with correct names |
| The mp4s themselves | Fine — decoding all 124 frames gives 124 files named `frame_000_of_124.png … frame_123_of_124.png` in the right order |

## Root cause

`/mnt/ai/comfyui/scripts/batch_game_clips.py`, line 83:

```python
def last_digits(path):
    m = re.findall(r"(\d+)", os.path.basename(path))
    return int(m[-1]) if m else 0
```

It takes the **last** run of digits in the basename. Every extracted frame is
named `frame_007_of_124.png` (see `extract_video_frames.py`), so the **last**
digit run is the clip **total**, `124`, for every single frame:

```
last_digits("/x/frame_000_of_124.png") -> 124
last_digits("/x/frame_045_of_124.png") -> 124
last_digits("/x/frame_123_of_124.png") -> 124
```

All 124 sort keys tie, `sorted()` is a stable no-op, and the list keeps whatever
order `glob()` returned — filesystem order:

```
glob + sorted(key=last_digits):
  frame_007, frame_029, frame_056, frame_045, frame_027, frame_116, frame_032, ...
```

The same function is used in three places, all affected:

| line | use | effect |
|---|---|---|
| 107 | `gate()` sample list | gate compares **random** frame pairs instead of consecutive ones — its "dead-still / cut spike / uneven motion" verdicts are unreliable (this is why Zookie's only gate failure read `dead-still interval (mad 0.12)`) |
| 187 | input list to `retro_post.py` | harmless to the output (retro_post keeps the input basename in the posted name) |
| 201 | `posted` list → copied to `anim_frames/<cid>/f###.png` | **this is the bug that ships**: the arbitrary order becomes the `f000…f123` numbering, and `pack_sheet.py` then sorts `f###` numerically, faithfully preserving the scramble |

`pack_sheet.py` already knows about this exact failure — its `frame_key()` strips
`_of_\d+$` first, with a comment saying "every frame of a clip ties on the total
and the sheet comes out shuffled while all per-file checks still pass".
`batch_game_clips.py` re-implemented a worse key and kept the bug.

## Evidence

Posted frames in `/mnt/ai/comfyui/output/clips/` carry the **true** frame index in
their name (`<cid>_frame_###_of_124.png`). Hashing each posted frame and each
cell of the shipped sheet gives the true permutation. Cell *i* of the sheet
contains:

| clip | cell 0 | cell 1 | cell 2 | in order? |
|---|---|---|---|---|
| brute_gleep | frame 41 | frame 24 | frame 54 | no |
| chip_chipmunk | 61 | 72 | 36 | no |
| henry_groundhog | 59 | 45 | 11 | no |
| reggy_armadillo | 69 | 8 | 77 | no |
| rory_rooster | 103 | 92 | 99 | no |
| scamper_monkey | 20 | 62 | 41 | no |
| skitter_gleep | 0 | 87 | 89 | no |
| tinhead | 39 | 80 | 12 | no |
| tortuga_tortoise | 92 | 5 | 98 | no |
| zookie | 112 | 121 | 10 | no |

All 10 sheets are a full permutation of their own frames — no frames are missing
or duplicated, they are simply in the wrong order.

**Why the reviews passed:** the adversarial reviewer's montages, the per-frame
pixel probes, the palette/edge/margin checks all read frames *by name*, so they
were all correct. Only the sheet loses the ordering — and a 16×8 grid of
near-identical idle poses hides a permutation. Even the review montage
(`picked = posted[::step]`) was drawn from the shuffled list.

(One harmless oddity: Tinhead's frames 122 and 123 are pixel-identical, so a
hash-based check of *that* sheet reports 123 unique cells. Not a bug.)

## Fix

### 1. Patch the sort key

In `/mnt/ai/comfyui/scripts/batch_game_clips.py`, replace `last_digits` with
`pack_sheet.py`'s key (or import it):

```python
def last_digits(path):
    """Ordering key: last digit run of the basename, ignoring the `_of_<total>`
    suffix written by extract_video_frames.py (`frame_007_of_124.png`).
    Without the strip, every frame of a clip ties on the total and the sheet
    comes out shuffled while all per-file checks still pass."""
    base = re.sub(r"_of_\d+$", "", os.path.splitext(os.path.basename(path))[0])
    m = re.search(r"(\d+)(?!.*\d)", base)
    return int(m.group(1)) if m else -1
```

All three call sites (lines 107, 187, 201) then order correctly, which also makes
the gate's MAD/exposure chain measure consecutive frames again.

### 2. Re-pack the 10 sheets (CPU only — no re-render)

The posted frames in `/mnt/ai/comfyui/output/clips/` are already correct and
correctly named, so only the packing step needs redoing:

```python
import glob, os, re, shutil
CLIPS = "/mnt/ai/comfyui/output/clips"
ANIM  = "/mnt/ai/comfyui/output/anim_frames"
for cid in ["scamper_monkey","chip_chipmunk","reggy_armadillo","henry_groundhog",
            "rory_rooster","tortuga_tortoise","zookie","tinhead","skitter_gleep","brute_gleep"]:
    adir = os.path.join(ANIM, cid)
    shutil.rmtree(adir, ignore_errors=True); os.makedirs(adir)
    posts = [p for p in glob.glob(os.path.join(CLIPS, f"{cid}_frame_*.png"))
             if not p.endswith("_view.png")]
    posts.sort(key=lambda p: int(re.search(r"_frame_(\d+)_of_", os.path.basename(p)).group(1)))
    assert len(posts) == 124, (cid, len(posts))
    for i, p in enumerate(posts):
        shutil.copyfile(p, os.path.join(adir, f"f{i:03d}.png"))
```

then, per character, exactly the invocation the batch already uses:

```bash
python3 /mnt/ai/comfyui/scripts/pack_sheet.py \
  --frames-dir /mnt/ai/comfyui/output/anim_frames/<cid> --pattern 'f*.png' \
  --cols 16 --fps 24 --name anim_<cid> \
  --out-prefix /home/angrygiant/github_projects/AweAliens/public/sprites/anim_<cid>
```

### 3. Verify

```python
import glob, os, re, hashlib
from PIL import Image
CLIPS = "/mnt/ai/comfyui/output/clips"
def tidx(n): return int(re.search(r"_frame_(\d+)_of_", os.path.basename(n)).group(1))
for cid in ("tinhead", "scamper_monkey"):
    h = {hashlib.md5(Image.open(p).convert("RGBA").tobytes()).hexdigest(): tidx(p)
         for p in glob.glob(f"{CLIPS}/{cid}_frame_*.png") if not p.endswith("_view.png")}
    sh = Image.open(f"/home/angrygiant/github_projects/AweAliens/public/sprites/anim_{cid}.png").convert("RGBA")
    order = [h.get(hashlib.md5(sh.crop(((i%16)*128,(i//16)*128,(i%16)*128+128,(i//16)*128+128)).tobytes()).hexdigest())
             for i in range(124)]
    print(cid, order[:8], "in order:", order == list(range(124)))
```

Expected after the fix: `[0, 1, 2, 3, 4, 5, 6, 7]` and `in order: True`
(Tinhead reports `False` only because frames 122/123 are identical pixels).

A dry run of exactly this on Tinhead was verified: the rebuilt sheet maps
cell *i* → frame *i*.

## Note for whoever applies it

- No game code changes are needed: `BattleScene.buildAnims()` and the
  `animf_<id>` JSON clamp are correct as they are.
- The JSON manifests keep the same shape (16 cols, 124 `[sx, sy]` entries,
  `fps: 24`); only the pixels in the PNGs change.
- Re-running `batch_game_clips.py` is **not** required and would cost GPU time;
  step 2 alone repairs everything currently in the repo.
