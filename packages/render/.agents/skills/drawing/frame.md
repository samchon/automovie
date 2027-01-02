# Place a frame

For playback, seeking, capture and encoding, place the compiler sample at the requested second. Determine the picture from the request, second and seed, independently of the clock and previous frame.

## Frame times

For frame sampling, take counts and seconds from the same published grid. Include the exact end only on the presentation grid. Apply the [capture sampling rules](../../../docs/capture-requests.md#times-and-views) before identifying the native frames.

| Use | Grid |
| --- | --- |
| Captions, sequences and interval stills | Encoded |
| Drawn video with cuts | Edited production |
| Takes and timeline controls | Presentation |

Keep explicitly requested drawn still times exact, even between frames or at the end. For an encoded file, accept only instants on its native frame grid.

## Pose

Read only the rig and sample, never an action or body part. In pose views, draw any rig's bones or, on request, the named landmarks on each body whose rig or supply declares them.

Correct a wrong pose in the declaration or compiler service that produced it. Never offset, smooth or solve it in Render.

- Apply morph weights before posing. Read skin contacts and strain from the geometry service using both morphs and pose.
- Read prepared motion without solving again. Request a contact solve through the SDK only for a live pose without a matching retained result.
- Invalidate each affected skinned mesh's pose after writing bones or morph influences outside the pose writer.
- Restore rest vertices when a contact ends.

Move a staged fluid's surface only with the waves listed in its motion; add no separate surface waves.

## Passes and seeks

Run only the passes the selected mode allows and their dependencies, as listed in the [pass reference](../../../docs/capture-requests.md#passes). Reuse prepared schedules and geometry.

After sampling shutter times or trails, place the drawn second again. Let a seek replace a placement while its pass is pending.

[Check frame placement](verification.md#frames) and [count compiler sessions](work.md).
