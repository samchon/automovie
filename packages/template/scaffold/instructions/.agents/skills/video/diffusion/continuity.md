# Continuity

Every request is a separate generation, so identity, light, color and motion can jump wherever two requests meet.

## Chaining requests

<!-- @reference The [VACE user guide](https://github.com/ali-vilab/VACE/blob/main/UserGuide.md) describes extension from selected frames. -->

For clip extension, use the accepted prior clip or selected frames in the endpoint's documented continuation role. When it continues from a boundary still, supply the matching frame.

Choose the boundary before end-of-take drift. Record the input and the pose and story state to carry through the seam. Use a supported lossless or high-bit-depth format when re-encoding would lose a required cue.

If continuation would lose a required cue, plan a cut when the edit permits it. For a required unbroken shot, resolve the endpoint choice before continuing.

## Across the film

Reuse the [description](prompts.md#shared-description) and frozen canon references for the states the request features. Select references within the endpoint's documented roles and limits. See [media records](../../production/media-records.md) for seed limits.

Bind recurring character references as elements where supported. Check photorealism restrictions. A compatible [checkpoint](models.md#layout-and-structural-control) may use a [LoRA](../../image/diffusion/consistency.md#character-lora) trained on accepted frames. Preserve voice under [generated sound](../../audio/generated-sound.md).

## Seams

Check every seam on the consecutive frames of both takes under [comparison](../../visual-debugging/comparison.md). Use [partial repair](finishing.md#partial-repair) when the endpoint can isolate the failed seam. Recheck both sides with the altered take.
