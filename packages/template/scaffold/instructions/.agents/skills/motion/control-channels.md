# Control channels

Render control channels from the performance. Use the chosen model's documentation to identify the channels it accepts.

## Channels to render

<!-- @reference [DiffusionRenderer](https://arxiv.org/abs/2501.18590) uses geometry and material buffers as rendering inputs. [ControlNet](https://github.com/lllyasviel/ControlNet) shows that each conditioning mechanism has a concrete input contract. -->

Render only the receiver's required channels. Use outlines for edge inputs and scene-projected points for exact tracks.

The `albedo` pass shows each drawn material's unlit base color on black. Check whether the coarse or detailed material carries the color the receiver needs. The pass omits roughness, metalness and emission.

Read the installed packages' documentation for what each channel outputs. A mode name or a plausible image does not establish the representation another tool expects. When no installed path produces an essential channel, tell the user.

Light coarse forms to show volume. Use [entity colors](../development/entities.md#coarse-first) and omit overlays, textures and lettering. Authored surface graphics, flat lettering included, draw only in the beauty, mask and `graphics` passes. The mask gives flames, screens and lettering their own ids, and depth carries open flames. A lantern's globe hides its flame from every pass but beauty.

Render from the scene any control mask a video request asks for, never estimate it from pictures.

## Dense channels

<!-- @reference [LooseControl](https://arxiv.org/html/2312.03079v1) studies coarse depth constraints. [Cosmos-Transfer1](https://arxiv.org/abs/2503.14492) demonstrates control weights that vary across space and time. -->

Dense conditioning carries placement and shape. Use the lightest documented control that preserves the required cue in a representative take.

## Channel alignment

<!-- @reference [Wan-Animate preprocessing](https://github.com/Wan-Video/Wan2.2/blob/main/wan/modules/animate/preprocess/UserGuider.md) lists what to inspect before generation. -->

Resolve format, camera, crop and time through [frame evaluation](frame-evaluation.md). Draw [matched passes](../visual-debugging/passes.md#matched-passes) from the same performance and view. Verify pose and event alignment.

Check the depth range, clipping and normal convention. Check whether mask colors identify subjects or positions. Keep depth, normal and mask values free of exposure, tone mapping and overlays. Render at the required size and rate when conversion would alter those values.

If the receiver exposes intermediate outputs, compare their framing, timing and subject assignments with matched submitted frames. Check any retargeted body against the poses and interactions the cue requires. Report mismatches. Verify that a substitute channel preserves the cue before using it.

## Handoff

Render the channels as guide passes with the render command's `--passes` option. Use them only under the [render report check](../production/media-records.md#render-reports), and render again on a mismatch. Keep mappings, palettes and sidecars under [media records](../production/media-records.md). Keep viewing encodes separate to preserve numeric depth and mask colors.

Inspect matched frames across the whole sequence under [capture times](../visual-debugging/capture.md#times). Check the receiver's input path. Report observed limits at assembly or generation. Without a commissioned generator, report compatibility as unverified.
