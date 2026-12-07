import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";
import type * as THREE from "three";

import type { IHumanPolygonPoseOutput } from "./IHumanPolygonPoseOutput";
import type { IHumanPolygonPoseSlot } from "./IHumanPolygonPoseSlot";
import { indexHumanPolygonPose } from "./indexHumanPolygonPose";
import { validatePlacement } from "./validatePlacement";

/**
 * Bind each admitted opening slot to its surface and diagnostic groups.
 *
 * A complete name match proves uniqueness and required-joint coverage. Each
 * sample still admits the borrowed placement values before changing the drawing.
 * Callers propagate the resulting local transforms together with actor staging.
 *
 * Binding the targets once and writing only their locals per sample follows
 * three.js/src/animation/PropertyBinding.js:PropertyBinding.bind, as
 * AnimationMixer._bindAction reuses it; the world matrices are composed later,
 * in the drawing's one world pass.
 */
export function prepareHumanPolygonPose(
  object: THREE.Group,
  bindings: ReadonlyMap<string, readonly THREE.Object3D[]>,
  required: readonly string[],
  opening: ReadonlyMap<string, IAutoMovieHumanBonePlacement>,
  chestDepth?: number,
): (output: IHumanPolygonPoseOutput) => void {
  const slots: IHumanPolygonPoseSlot[] = Array.from(
    opening.keys(),
    (bone: string): IHumanPolygonPoseSlot => ({
      bone,
      targets: bindings.get(bone),
    }),
  );
  return (output: IHumanPolygonPoseOutput): void => {
    const { posed }: IHumanPolygonPoseOutput = output;
    const compression: number =
      chestDepth === undefined
        ? 0
        : Math.min(chestDepth, Math.max(0, output.compression ?? 0));
    if (posed.length === slots.length) {
      let i: number = 0;
      for (; i < slots.length; ++i) {
        const placement: IAutoMovieHumanBonePlacement = posed[i]!;
        if (placement.bone !== slots[i]!.bone) break;
        validatePlacement(placement);
      }
      if (i === slots.length) {
        for (let j: number = 0; j < slots.length; ++j) {
          const { targets }: IHumanPolygonPoseSlot = slots[j]!;
          if (targets !== undefined) place(posed[j]!, targets, compression);
        }
        return;
      }
    }

    const placements: ReadonlyMap<string, IAutoMovieHumanBonePlacement> =
      indexHumanPolygonPose(posed, required);
    for (const [bone, targets] of bindings)
      place(placements.get(bone)!, targets, compression);
  };

  /**
   * Write a bone's flat groups, keeping the chest back fixed as it compresses.
   *
   * The chest's +X depth shrinks from `D` to `D - c` and its center moves back
   * by `c / 2` along the placed forward axis.
   */
  function place(
    placement: IAutoMovieHumanBonePlacement,
    targets: readonly THREE.Object3D[],
    compression: number,
  ): void {
    const flattened: boolean = placement.bone === "chest" && compression > 0;
    for (const target of targets) {
      target.position.set(...placement.position);
      target.quaternion.set(...placement.rotation);
      if (flattened) {
        const [x, y, z, w] = placement.rotation;
        target.position.x -= (compression / 2) * (1 - 2 * (y * y + z * z));
        target.position.y -= (compression / 2) * (2 * (x * y + w * z));
        target.position.z -= (compression / 2) * (2 * (x * z - w * y));
        target.scale.set((chestDepth! - compression) / chestDepth!, 1, 1);
      } else target.scale.set(1, 1, 1);
      // The drawing's world pass composes these locals, even when hidden.
      if (!target.matrixAutoUpdate || target.parent?.parent !== object)
        target.updateMatrix();
    }
  }
}
