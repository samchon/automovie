import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareLerp } from "./prepareLerp";

/**
 * The joints either posture sets, the other's an absent zero: the first's, then
 * those the second alone sets.
 */
export function prepareJoints(
  from: IAutoMovieMotionHumanPosture["joints"],
  to: IAutoMovieMotionHumanPosture["joints"],
): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
  const bones = Object.keys({ ...from, ...to }) as AutoMovieHumanoidBone[];
  const joints = bones.map((bone) => {
    const a: readonly [number, number, number] = from[bone] ?? [0, 0, 0];
    const b: readonly [number, number, number] = to[bone] ?? [0, 0, 0];
    return {
      bone,
      flexion: prepareLerp(a[0], b[0]),
      abduction: prepareLerp(a[1], b[1]),
      twist: prepareLerp(a[2], b[2]),
    };
  });
  return (weight: number): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, flexion, abduction, twist } of joints)
      out[bone] = [flexion(weight), abduction(weight), twist(weight)];
    return out;
  };
}
