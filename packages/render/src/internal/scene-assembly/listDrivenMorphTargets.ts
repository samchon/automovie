import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * The names and weights of a mesh's morph targets that the rig weighs, in target
 * order, which a built mesh records for `applyPose`. Names and weights only:
 * `Object3D.clone` copies userData through JSON, and the delta buffers already
 * live in the geometry.
 */
export function listDrivenMorphTargets(
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
): Pick<IAutoMovieMeshMorphTarget, "name" | "weight">[] {
  return (targets ?? []).flatMap(({ name, weight }) =>
    weight ? [{ name, weight }] : [],
  );
}
