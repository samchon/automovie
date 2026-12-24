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

## Count update work

Observe the actual draw caller's diagnostics and the compiler's service calls. Count pieces written, vertices scattered, bytes uploaded and normal computations.

Expect this work from a rest-shape edit:

| Edit | Expected work |
| --- | --- |
| First | Detaches each written piece and uploads it in full |
| Identical repeat | No detach, upload or normal recomputation |
| Changed span within the partial-upload limit, after a completed full upload | Uploads only that span without detaching |
| Changed span over the limit, or with a full upload pending | Uploads the full buffer |

An in-memory test never uploads, so a changed buffer stays on the full path. Call the attribute's `onUploadCallback` before checking a partial upload.

## Playback checks

Choose the rigs and cases under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations).

- Read one clip in every seek order of the [work-count rules](../../../../../.agents/skills/development/testing/unit.md#work-count-guards), and count scene traversals, rig reads and buffer versions across frames.
- Count the solves, searches and integrations that run while a frame is read, and require none under the [stage rules](../../../../../.agents/skills/optimization/work.md#stage).
- Check both sides of the last regular frame and the exact end with a duration that is not a whole number of frames.
- Drive contact through separated, overlapping and separated poses, and require the rest vertices to return.
