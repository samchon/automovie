import { AutoMovieEngineQuaternion, AutoMovieEngineSwingTwistRange } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";
import { blendHumanJointClipped } from "./blendHumanJointClipped";
import { blendHumanJointRotationOf } from "./blendHumanJointRotationOf";
import { blendHumanJointReadRotation } from "./blendHumanJointReadRotation";

/*
 * One endpoint pair's reader, its branch prepared once: a joint with a fixed
 * freedom (no frame) blends its angles linearly; a ball joint on the shorter
 * arc of its two rotations, or inside its swing-twist range where it declares
 * one (`AutoMovieEngineSwingTwistRange.blend`).
 */
export function blendHumanJointPair(
  frame: IHumanJointBlendFrame | null,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): (share: number) => readonly [number, number, number] {
  if (frame === null)
    return blendHumanJointClipped(from, to, (at: number): readonly [number, number, number] => [
      from[0] + (to[0] - from[0]) * at,
      from[1] + (to[1] - from[1]) * at,
      from[2] + (to[2] - from[2]) * at,
    ]);
  const { constraint, range }: IHumanJointBlendFrame = frame;
  const a: IAutoMovieQuaternion = blendHumanJointRotationOf(from, frame);
  const b: IAutoMovieQuaternion = blendHumanJointRotationOf(to, frame);
  if (constraint === null || range === undefined) {
    const turn: (share: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(a, b);
    return blendHumanJointClipped(from, to, (at: number): readonly [number, number, number] =>
      blendHumanJointReadRotation(AutoMovieEngineQuaternion.normalize(turn(at)), frame),
    );
  }
  const turn: (share: number) => IAutoMovieQuaternion =
    AutoMovieEngineSwingTwistRange.prepareBlend(a, b, constraint, range);
  return blendHumanJointClipped(from, to, (at: number): readonly [number, number, number] =>
    blendHumanJointReadRotation(turn(at), frame),
  );
}
