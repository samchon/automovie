---
name: verification
description: Checks drawn geometry against independent oracles, playback across read orders and the work of live updates.
---

# Verification

Judge a drawn result by what the viewer, the capture or a recipient reads, never by the arrays one path wrote.

## Differential checks

- Separate wiring checks from arithmetic checks. Comparing a path with the same Three function it calls, or with a fresh preparation that calls it too, proves only that the path reaches that function with the right inputs. An arithmetic check needs an implementation that shares no code, such as the export's own derivation read back through Three's `GLTFLoader`.
- Give the oracle the same inputs. A field authored on one side and omitted on the other makes a different case, not a defect.
- Choose inputs where paths can disagree: binary32 sums that absorb a face, repeated indices, reversed winding, unreferenced vertices, split morph regions, every stock primitive and curved atlases.
- Compare through each piece's source-vertex map, so every copy of a seam vertex is checked.
- Show that the old path fails the new case, by running it or by a stated counterexample, before trusting the check.

## Count update work

Pass `onDiagnostics` to `applyShape` at the actual caller and read the pieces written, vertices scattered, upload bytes and normal recomputations.

| Edit | Expected work |
| --- | --- |
| First | Detaches each written piece and uploads it in full |
| Identical repeat | Detaches and uploads nothing; omitted normals are still recomputed |
| Changed span of at most half the buffer, after an upload | Detaches nothing and uploads that span |

An in-memory test never uploads, so a changed buffer stays on the full path. Call the attribute's `onUploadCallback` before checking a partial upload.

## Playback checks

- Read one clip forward, reversed, shuffled and repeated. Require the exact pose that a reset cursor gives at each second.
- Check both sides of the last regular frame and the exact end with a duration that is not a whole number of frames.
- Drive contact through separated, overlapping and separated poses, and require the rest vertices to return.
- Count scene traversals, rig reads and buffer versions across frames under the [work-count rules](../../../../../.agents/skills/development/testing/unit.md#work-count-guards).
