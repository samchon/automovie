---
name: verification
description: Checks drawn geometry against independent oracles, playback across read orders and the work of live updates.
---

# Verification

Judge a drawn result by what the viewer, the capture or a recipient reads, never by the arrays one path wrote.

## Differential checks

- Compare drawing and reimport through Three's `GLTFLoader` to check both consumers of the compiler's attributes. To check the arithmetic itself, use an independent reference in tests. Two consumers of the same prepared buffers can agree on a wrong value.
- Give the oracle the same inputs. A field authored on one side and omitted on the other makes a different case, not a defect.
- Choose inputs where paths can disagree: binary32 sums that absorb a face, repeated indices, reversed winding, unreferenced vertices, split morph regions, every stock primitive and curved atlases.
- Compare through each piece's source-vertex map, so every copy of a seam vertex is checked.
- Show that the old path fails the new case, by running it or by a stated counterexample, before trusting the check.

## Count update work

Observe the actual draw caller's diagnostics and the compiler's service calls. Count pieces written, vertices scattered, bytes uploaded and normal computations.

The span checks below cover the existing three-component Float32 rest-shape path in [writeRestShapeGeometry](../../../src/internal/scene-assembly/writeRestShapeGeometry.ts). Measure the span from the first through the last changed component. Apply the half-buffer boundary only after a completed upload with no forced or pending full write and room for another update range. Preserve a full write when any of these conditions fails. A different threshold needs source evidence and measurements from the compiler owner for the affected path.

| Edit | Expected work |
| --- | --- |
| First | Detaches each written piece and uploads it in full |
| Identical repeat with a valid prepared result | No detach, upload or normal recomputation |
| Eligible changed span at most half the buffer | Uploads only that span without detaching |
| Changed span over half the buffer | Uploads the full buffer |

An in-memory test never uploads, so a changed buffer stays on the full path. Call the attribute's `onUploadCallback` before checking a partial upload.

## Playback checks

- Read one clip forward, reversed, shuffled and repeated. Require the exact pose that a reset cursor gives at each second.
- Check both sides of the last regular frame and the exact end with a duration that is not a whole number of frames.
- Drive contact through separated, overlapping and separated poses, and require the rest vertices to return.
- Count scene traversals, rig reads and buffer versions across frames under the [work-count rules](../../../../../.agents/skills/development/testing/unit.md#work-count-guards).
