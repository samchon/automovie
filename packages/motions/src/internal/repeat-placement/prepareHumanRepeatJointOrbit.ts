import type {
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanRepeatJoint,
} from "@automovie/interface";

import type { AutoMovieMotionHumanRepeat } from "../../authoring/AutoMovieMotionHumanRepeat";
import { prepareHumanRangeLimit } from "../reach-range/prepareHumanRangeLimit";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Construct joint-cycle offsets from signed clinical excursion shares. */
export function prepareHumanRepeatJointOrbit(
  props: AutoMovieMotionHumanRepeat.IJointOrbit,
): IAutoMovieMotionHumanRepeatJoint {
  const flexion: number = HumanMotionBound.within(
    "flexion",
    props.flexion,
    -1,
    1,
    "share",
  );
  const abduction: number = HumanMotionBound.within(
    "abduction",
    props.abduction,
    -1,
    1,
    "share",
  );
  const angles: IAutoMovieMotionHumanJoints.Angles = {};
  const orbit: IAutoMovieMotionHumanJoints.Angles = {};
  for (const bone of props.bones) {
    const limit: ReturnType<typeof prepareHumanRangeLimit> =
      prepareHumanRangeLimit(bone);
    angles[bone] = [flexion * (limit("flexion") ?? 0), 0, 0];
    orbit[bone] = [0, abduction * (limit("abduction") ?? 0), 0];
  }
  return { type: "joint", angles, orbit };
}
