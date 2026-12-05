import type { IAutoMovieSampledChannel } from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";

/**
 * Write an already-authoritative sample table to borrowed Three scene objects.
 *
 * Transforms use engine vector/quaternion order and write parent-local fields;
 * the caller supplies samples in that frame, with no world-to-local conversion
 * here. Morph weights address each descendant mesh's glTF index order, stop at
 * its influence count and preserve omitted entries. Missing objects and
 * non-node channels are skipped. The current four-path switch does not assert
 * exhaustiveness for future unions.
 */
export function applySampledObjectMotion(
  sampled: readonly (IAutoMovieSampledChannel | undefined)[],
  resolve: (node: string) => THREE.Object3D | undefined,
): void {
  for (const entry of sampled) {
    if (entry === undefined) continue;
    const { channel, value }: IAutoMovieSampledChannel = entry;
    if (channel.kind !== "node") continue;
    const object: THREE.Object3D | undefined = resolve(channel.node);
    if (object === undefined) continue;
    switch (channel.path) {
      case "translation":
        object.position.set(value[0]!, value[1]!, value[2]!);
        break;
      case "rotation":
        object.quaternion.set(value[0]!, value[1]!, value[2]!, value[3]!);
        break;
      // scale is a first-class engine channel (sampleClip validates width 3,
      // resolveFrame composes it into node matrices). Dropping it rendered
      // scaling props rigid while every engine consumer saw them grow (#1049)
      case "scale":
        object.scale.set(value[0]!, value[1]!, value[2]!);
        break;
      case "weights":
        applyMorphWeights(object, value);
        break;
    }
  }
}

/**
 * Write a sampled `weights` vector onto every morphable mesh under `object`.
 *
 * The fourth node path was the last one this helper dropped in silence (#1357):
 * the artifact gate accepts a `weights` track, `resolveFrame` interpolates it
 * into its `weights` output, and the render left the mesh at whatever it
 * already had, so a committed clip that morphs a prop validated clean and
 * changed nothing on screen. Same class as `scale` before #1049.
 *
 * The vector is INDEXED, not named: entry `i` drives morph target `i`, the glTF
 * order the mesh was built or imported with. That is the only convention
 * available here, because a track addresses a node rather than a channel name,
 * and it is deliberately different from applyExpression, which drives
 * semantic ARKit/preset channels BY NAME on an expression sink.
 *
 * A mesh with no morph targets is skipped, and a vector longer than a mesh's
 * influence array writes the entries that exist: a clip authored against one
 * model must not throw when a host swaps in another, the same tolerance the
 * unresolved-node case above already has.
 */
function applyMorphWeights(object: THREE.Object3D, value: number[]): void {
  object.traverse((child: THREE.Object3D): void => {
    const influences: number[] | undefined =
      AutoMovieRenderThreeKind.isMesh(child) ||
      AutoMovieRenderThreeKind.isLine(child) ||
      AutoMovieRenderThreeKind.isPoints(child)
        ? child.morphTargetInfluences
        : undefined;
    if (influences === undefined) return;
    const count: number = Math.min(influences.length, value.length);
    let changed: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      changed ||= influences[i] !== value[i];
      influences[i] = value[i]!;
    }
    if (!changed) return;
    if (AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(child))
      child.invalidatePose();
    else if (AutoMovieRenderThreeKind.isSkinnedMesh(child))
      AutoMovieRenderSkinnedMesh.clearBounds(child);
  });
}
