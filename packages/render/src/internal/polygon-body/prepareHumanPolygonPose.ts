import type * as THREE from "three";

import type { IAutoMovieRenderFigureBonePlacement } from "../../scene/skeletal/IAutoMovieRenderFigureBonePlacement";
import type { IHumanPolygonPoseOutput } from "./IHumanPolygonPoseOutput";
import type { IHumanPolygonPoseSlot } from "./IHumanPolygonPoseSlot";
import type { IHumanPolygonPressed } from "./IHumanPolygonPressed";
import { indexHumanPolygonPose } from "./indexHumanPolygonPose";
import { pressHumanPolygonPart } from "./pressHumanPolygonPart";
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
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): targets bound once and
 * written for each sample
 */
export function prepareHumanPolygonPose(
  object: THREE.Group,
  bindings: ReadonlyMap<string, readonly THREE.Object3D[]>,
  required: readonly string[],
  opening: ReadonlyMap<string, IAutoMovieRenderFigureBonePlacement>,
  pressed: IHumanPolygonPressed | null,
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
      pressed === null
        ? 0
        : Math.min(pressed.depth, Math.max(0, output.compression ?? 0));
    if (posed.length === slots.length) {
      let i: number = 0;
      for (; i < slots.length; ++i) {
        const placement: IAutoMovieRenderFigureBonePlacement = posed[i]!;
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

    const placements: ReadonlyMap<string, IAutoMovieRenderFigureBonePlacement> =
      indexHumanPolygonPose(posed, required);
    for (const [bone, targets] of bindings)
      place(placements.get(bone)!, targets, compression);
  };

  /**
   * Write a bone's flat groups, keeping the back of a pressed one fixed.
   *
   * Unchanged quaternions skip
   * `Quaternion.set` so `three.js` r187 `src/core/Object3D.js:onQuaternionChange`
   * (MIT) does not recompute Euler angles via `setFromQuaternion`, following
   * Godot's `Node3D::set_quaternion` dirty guard (`godot/scene/3d/node_3d.cpp`,
   * MIT), while `Object.is` preserves bit-exact `-0`/`+0` parity.
   *
   * @reference [Godot](https://github.com/godotengine/godot): an unchanged rotation
   * left as it is
   */
  function place(
    placement: IAutoMovieRenderFigureBonePlacement,
    targets: readonly THREE.Object3D[],
    compression: number,
  ): void {
    const flattened: IHumanPolygonPressed | null =
      compression > 0 && placement.bone === pressed?.bone ? pressed : null;
    const position: IAutoMovieRenderFigureBonePlacement["position"] =
      placement.position;
    const rotation: IAutoMovieRenderFigureBonePlacement["rotation"] =
      placement.rotation;
    const { x: px, y: py, z: pz } = position;
    const { x: qx, y: qy, z: qz, w: qw } = rotation;

    for (let t: number = 0; t < targets.length; ++t) {
      const target: THREE.Object3D = targets[t]!;
      target.position.set(px, py, pz);
      const q: THREE.Quaternion = target.quaternion;
      if (
        !Object.is(q.x, qx) ||
        !Object.is(q.y, qy) ||
        !Object.is(q.z, qz) ||
        !Object.is(q.w, qw)
      )
        q.set(qx, qy, qz, qw);
      if (flattened !== null)
        pressHumanPolygonPart(target, flattened.depth, compression);
      else if (
        target.scale.x !== 1 ||
        target.scale.y !== 1 ||
        target.scale.z !== 1
      )
        target.scale.set(1, 1, 1);
      // The drawing's world pass composes these locals, even when hidden.
      if (!target.matrixAutoUpdate || target.parent?.parent !== object)
        target.updateMatrix();
    }
  }
}
