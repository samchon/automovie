# Retargeting

Check a supplied clip against the prepared [rig](../3d-modeling/rigging.md) and its intended use. Retarget it when rest pose, proportions or target channels differ. Read the installed import and kinematics APIs.

## Source and target meanings

<!-- @reference [Motion Graphs](https://graphics.cs.wisc.edu/Papers/2002/KGP02/mograph.pdf), Sections 3–4, and [parameterized motions](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/ParamMotion/motionFamilies.pdf), Section 1.1.2, on reusable transitions and bounded parameters for captured motion. -->

Freeze the clip under [media records](../production/media-records.md#records). Record conversion settings, skeleton, rest pose, time convention and any root, bone, axis or unit maps.

Convert rotations using supported operations. Preserve warnings, refusals and rig limits.

Set root scale from meaningful dimensions, then confirm facing, root path, reach, foot positions and attached props. Fix an unreachable support at the rig, staging or path, because a different outcome is a narrative change.

## Contacts and time

<!-- @reference [Spatial Relationship Preserving Character Motion Adaptation](https://history.siggraph.org/?p=105435) and [Spatiotemporal Retargeting](https://arxiv.org/abs/2610.30540) on keeping body–object relations at critical stages. [Semi-Procedural Locomotion](https://runevision.com/thesis/) adapts gait cycles to terrain with one heel-and-toe constraint. -->

Bind supports and grasps to their actual ground or object frame. Check sliding, penetration, floating, reach, support transfer and release through the motion, using [physical feedback](physical-feedback.md) for supported correction.

Inspect the actual body–object contacts at the act's critical stages and key body parts, rather than weighting every frame and part alike. Footskate cleanup that holds each plant by stretching the leg ([Kovar, Schreiner and Gleicher 2002](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup)) does not suit a rigid rig, whose limbs cannot stretch.

Follow [frame evaluation](frame-evaluation.md) to check interpolation, root path and contacts at output times, extrema and cuts. Preserve interpolation, quaternions, scale and morph weights. Compare baked or simplified clips at output times and between-key extrema. See [glTF animation](https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc#animations) for interchange.

## Acceptance

Under the [behaviors contract](../contracts/development/behaviors.md), compare the whole source and result from matched and scene views. Use tolerances from the commission. Record the accepted clip, rig, diagnostics and inputs. Recheck after clip or rig changes.

Inspect sliding, self-penetration and infeasible motion in the played clip. For a contact that must bear weight or produce a response, verify it with a supported physical check.
