# Retargeting

Retarget external motion before use and after proportion or rig changes. Read the source, [rig](../3d-modeling/rigging.md), screenplay and installed import and kinematics APIs. Derive timing, contacts and meaning from clip data.

## Source and target meanings

<!-- @reference [Motion Graphs](https://graphics.cs.wisc.edu/Papers/2002/KGP02/mograph.pdf), Sections 3–4, and [parameterized motions](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/ParamMotion/motionFamilies.pdf), Section 1.1.2, on reusable transitions and bounded parameters for captured motion. -->

Freeze source and conversion settings. Record skeleton, rest pose, time convention, root path, scale, rights and bone, axis, unit and frame maps. Run motion diffusion's clip checks first for generated or captured clips.

Convert rotations using supported operations. Preserve warnings, refusals and rig limits.

Set root scale from meaningful dimensions, then confirm facing, root path, reach, foot positions and attached props. Fix an unreachable support at the rig, staging or path, because a different outcome is a narrative change.

## Contacts and time

<!-- @reference [Spatial Relationship Preserving Character Motion Adaptation](https://history.siggraph.org/?p=105435) and [Spatiotemporal Retargeting](https://arxiv.org/abs/2610.30540) on keeping body–object relations at critical stages. [Semi-Procedural Locomotion](https://runevision.com/thesis/) adapts gait cycles to terrain with one heel-and-toe constraint. -->

Bind supports and grasps to their actual ground or object frame. Check sliding, penetration, floating, reach, support transfer and release through the motion, using [physical feedback](physical-feedback.md) for supported correction.

Inspect the actual body–object contacts at the act's critical stages and key body parts, rather than weighting every frame and part alike. Footskate cleanup that holds each plant by stretching the leg ([Kovar, Schreiner and Gleicher 2002](https://research.cs.wisc.edu/graphics/Gallery/kovar.vol/Cleanup)) does not suit a rigid rig, whose limbs cannot stretch.

Follow [frame evaluation](frame-evaluation.md) to check interpolation, root path and contacts at output times, extrema and cuts. Preserve interpolation, quaternions, scale and morph weights. Compare baked or simplified clips at output times and between-key extrema. See [glTF animation](https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc#animations) for interchange.

## Acceptance

Under the [behaviors contract](../contracts/development/behaviors.md), compare the whole source and result from matched and scene views. Use tolerances from the commission. Record the accepted clip, rig, diagnostics and inputs. Recheck after clip or rig changes.

Inspect foot sliding, self-penetration and physically infeasible motion yourself, rather than expecting a downstream tracker or generator to repair them ([General Motion Retargeting](https://arxiv.org/abs/2510.02252)). Kinematic similarity does not show a dynamically feasible contact. When the task needs that contact, take it from supported contact or physics evidence ([Shooting for Contact](https://arxiv.org/abs/2608.03116)).
