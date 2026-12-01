import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import type { IHumanHeldJoints } from "./IHumanHeldJoints";

/*
 * Joint tracks that hold joints at fixed angles over a window, under one weight
 * when one is given.
 */
export function prepareHeldJoints(
  props: IHumanHeldJoints,
): IAutoMovieMotionHumanPreparedJoint[] {
  return (Object.keys(props.joints) as AutoMovieHumanoidBone[]).map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => ({
      type: "joint",
      from: props.from,
      to: props.to,
      bone,
      blend: "replace",
      angles: {
        times: [0],
        width: 3,
        degree: 0,
        coefficients: [...props.joints[bone]!],
      },
      ...(props.weight === undefined ? {} : { weight: props.weight }),
    }),
  );
}
