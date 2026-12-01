import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

/*
 * Joint tracks that hold joints at fixed angles over a window, under one weight
 * when one is given.
 */
export function prepareHeldJoints(
  props: prepareHeldJoints.IProps,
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

export namespace prepareHeldJoints {
  /* The joints held and their window. */
  export interface IProps {
    /* The first second. */
    from: number;

    /* The last second. */
    to: number;

    /* The angles, clinical degrees by bone. */
    joints: IAutoMovieMotionHumanPosture["joints"];

    /* Their weight over the motion beneath; 1 when absent. */
    weight?: IAutoMovieMotionHumanPreparedCurve;
  }
}
