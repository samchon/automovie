import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanAimTrackKeys } from "./IHumanAimTrackKeys";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/**
 * Aim a bone chain at a live input on every sample.
 *
 * Require one weight in [0, 1] per bone and a weight of 1 on the chain's root,
 * which turns last, so the axis reaches the target.
 */
export function prepareHumanAimTrack(
  keys: IHumanAimTrackKeys,
  context?: Pick<IAutoMovieMotionHumanActionContext, "subject" | "offset">,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedAim, IAutoMovieMotionError, null> {
  if (
    keys.weights.length !== keys.bones.length ||
    keys.weights[0] !== 1 ||
    keys.weights.some((weight: number): boolean => weight < 0 || weight > 1)
  )
    return refuseHumanMotion({
      ...(context === undefined ? {} : { performer: context.subject }),
      kind: "parameter",
      axis: "weights",
      value: keys.weights,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `an aim's weights must number its ${keys.bones.length} bones, each in [0, 1] and the first 1`,
      fix: "give the chain's root 1",
    }, context === undefined ? undefined : context.offset + keys.start);
  return { success: true, value: {
    type: "aim",
    ...prepareHumanTrackBase(keys),
    input: keys.input,
    chain: keys.bones.map(
      (
        bone: AutoMovieHumanoidBone,
        i: number,
      ): IAutoMovieMotionHumanPreparedAim.ILink => ({
        bone,
        weight: keys.weights[i]!,
      }),
    ),
    axis: keys.axis,
    ...(keys.point === undefined ? {} : { point: keys.point }),
  } };
}
