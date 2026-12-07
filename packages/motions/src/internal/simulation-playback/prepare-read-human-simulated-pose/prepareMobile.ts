import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareComponent } from "./prepareComponent";
import { rest } from "./rest";

/**
 * A fewer-axis joint's clinical record from the solver's free coordinates: each
 * free axis's coordinate `2 atan(q.axis / w)` in degrees, mapped to its
 * clinical axis as `rest + coordinateSign * angle`, the inverse of the
 * profile's `sign * (clinical - rest) / restSign` reading; a clinical axis with
 * no free axis reads null, its rest.
 */
export function prepareMobile(
  bone: AutoMovieHumanoidBone,
  joint: IAutoMoviePhysicalJoint,
): (frame: IAutoMoviePhysicalFrame["bodies"][string]) => IAutoMovieJointPose {
  // The free axis each clinical axis is read on, the last one that names it.
  function free(
    clinical: AutoMovieClinicalAxis,
  ): (q: IAutoMovieQuaternion) => number | null {
    const axis: IAutoMoviePhysicalJoint["axes"][number] | undefined =
      [...joint.axes].reverse().find(
        ({ channel }: IAutoMoviePhysicalJoint["axes"][number]): boolean =>
          channel.slice(channel.lastIndexOf(".") + 1) === clinical,
      );
    if (axis === undefined) return (): null => null;
    const neutral: number = rest(bone, clinical);
    const sign: number = axis.coordinateSign ?? 1;
    const component: (q: IAutoMovieQuaternion) => number = prepareComponent(
      axis.axis,
    );
    return (q: IAutoMovieQuaternion): number =>
      neutral +
      sign *
        ((2 *
          Math.atan2(component(q) * (q.w < 0 ? -1 : 1), Math.abs(q.w)) *
          180) /
          Math.PI);
  }
  const flexion: ReturnType<typeof free> = free("flexion");
  const abduction: ReturnType<typeof free> = free("abduction");
  const twist: ReturnType<typeof free> = free("twist");
  return (
    frame: IAutoMoviePhysicalFrame["bodies"][string],
  ): IAutoMovieJointPose => {
    const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(
        AutoMovieEngineQuaternion.multiply(
          frame[joint.parent]!.rotation,
          joint.parentFrame.rotation,
        ),
      ),
      AutoMovieEngineQuaternion.multiply(
        frame[bone]!.rotation,
        joint.childFrame.rotation,
      ),
    );
    return {
      bone,
      flexion: flexion(q),
      abduction: abduction(q),
      twist: twist(q),
    };
  };
}
