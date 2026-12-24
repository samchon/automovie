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

Cover a first rest-shape edit, an identical repeat and a changed span on each side of the partial-upload limit, and require the work that [sharing prepared buffers](../drawn-geometry/SKILL.md#share-prepared-buffers) allows. An identical repeat does none.

An in-memory test never uploads, so a changed buffer stays on the full path. Call the attribute's `onUploadCallback` before checking a partial upload.

## Playback checks

Choose the rigs and cases under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations).

- Read one clip in every seek order of the [work-count rules](../../../../../.agents/skills/development/testing/unit.md#work-count-guards), and count scene traversals, rig reads and buffer versions across frames.
- Count the solves, searches and integrations that run while a frame of a prepared motion is read, and require none under the [stage rules](../../../../../.agents/skills/optimization/work.md#stage). Only a live pose solves its contacts, when no kept result fits.
- Check both sides of the last regular frame and the exact end with a duration that is not a whole number of frames.
- Drive contact through separated, overlapping and separated poses, and require the rest vertices to return.
