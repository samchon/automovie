---
name: verification
description: Checks drawn geometry against independent oracles and counts the work of live updates.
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

Read the deterministic update statistics at the actual caller: pieces written, vertices scattered, upload bytes and normal recomputations. Compare the first edit with a steady repeat. A repeat that detaches, allocates or uploads in full again has lost its reuse.
