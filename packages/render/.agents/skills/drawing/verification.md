# Verify drawing

Apply these checks during authorized verification. Use the [capture plan](../../../../../.agents/skills/visual-debugging/capture.md#cells) for visual evidence.

## Frames

Compare direct and sequential reads on both sides of cuts across scenes, surfaces and formats. Check masks, depth, occlusion and normal sums against the compiled scene.

Seek first into a hold, then backward across pickup and forward through release. Compare the drawn position and orientation with the sampled frames. Inspect the approach and departure for sliding, snapping or a second application of the carrier transform.

After reverting an edit, require the output and faults to match a fresh draw.

## GPU passes

For [instancing or GPU acceleration](../../../../../.agents/skills/optimization/measurement.md#instancing-and-gpu-acceleration), compare picking, bounds, shadows and transparent draw order across detail changes and seeks.

Report GPU passes, shadows, alpha, mipmaps and cartoon pictures as unverified until captured and inspected. Never infer visual quality or GPU capability from drawing arithmetic tests alone.

## Exported geometry

Compare the drawing with a reimport through Three's `GLTFLoader`. Check the arithmetic against an independent reference that does not share the readers' buffer.

Require equal binary32 values when both sides narrow the same binary64 value. If only one side divides a unit direction by its length before rounding, allow one binary32 spacing on [0.5, 1] per component.

When Three computes a zero vector for an omitted normal, expect +Z in glTF. If a face uses that vertex, check that the export reports the affected part.
