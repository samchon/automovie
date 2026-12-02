# Finishing

Before assembly, resolve any repair, conform and matching the take needs. Keep derivatives beside the original under [media records](../../production/media-records.md#records). Follow [film sound](../../audio/film-sound.md) for sound.

## Finishing steps

### Partial repair

Repair a local flaw in place when its boundaries, continuity and unaffected cues can be checked. Use a retake if repair fails those checks. Choose one of these methods for a local repair.

- regenerate a time range and keep the rest;
- regenerate a masked region over its frames;
- edit by instruction, saying what changes and that everything else stays;
- re-sync a face to the accepted dialogue audio with a dubbing model.

A dubbing model can alter more of the picture than the mouth. Recheck identity, camera, resolution and contacts after dubbing. See [video models](models.md#other-roles).

Compare untouched frames at matched times and step through the repair boundaries. Re-encoding can affect both.

### Upscaling

Upscale the selected take if the approved delivery size requires it. Verify identity on stills after generative upscaling.

### Frame-rate conform

When a take's decoded frame timing differs from the delivery profile, use the conform method recorded in project context. Check picture timing and any sound against it after conversion.

| Method | Check |
| --- | --- |
| Interpolation | Creates in-between frames. Check consecutive contact frames |
| Speed change | Check pitch when the take includes sound |
| Duplicated or dropped frames | Watch moving edges for judder |

### Take matching

Read take color tags. Record one working color space in project context and assign each take's input space before grading. Preserve tags across encoding and account for SDR clipping.

Match neighboring takes by grading if they can carry the look. Repair the shot or retake if grade cannot correct a lighting mismatch or recover a clipped cue. Use shared grain if it suits the adopted look.

## Compositing

If a take fails to carry required text or graphics, composite the clean render. For surface graphics, use the render command's `graphics` pass with the alpha convention in its `record.json`. For raised lettering, use the beauty pass and its node's mask.

The `graphics` pass goes through a transition as the picture does, so composite it frame for frame, without cutting it at the transition.

For a commissioned 3D element over a generated take, render that layer with `--background transparent`. Use the matched files from the [render report check](../../production/media-records.md#render-reports).

## Provenance and disclosure

Record credentials and watermarks under [media records](../../production/media-records.md#records). Preserve signed originals and required markers. Include them at handoff.

Confirm the release's required disclosures and record them in the [delivery profile](../../production/project-context.md#the-delivery-profile). Ask the user when the release destination or reserved choices remain open.
