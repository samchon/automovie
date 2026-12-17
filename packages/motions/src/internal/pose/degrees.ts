import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { varyHumanQuantity } from "../seeded-variation/varyHumanQuantity";
import type { IAdded } from "./IAdded";
import type { IRead } from "./IRead";

/** The angles in degrees, each ranged angle read once at the performer's skill, with its reading. */
export function degrees(
  context: IAutoMovieMotionHumanActionContext,
  angles: IAutoMovieMotionHumanPose.Angles,
): IAdded[] {
  function read(angle: IAutoMovieMotionHumanPose.Angle): IRead {
    if (typeof angle === "number") return { value: angle, uses: [] };
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      varyHumanQuantity(context, { range: angle });
    return { value: quantified.value, uses: [quantified.use] };
  }
  return (
    Object.entries(angles) as [
      AutoMovieHumanoidBone,
      readonly [
        IAutoMovieMotionHumanPose.Angle,
        IAutoMovieMotionHumanPose.Angle,
        IAutoMovieMotionHumanPose.Angle,
      ],
    ][]
  ).map(
    ([bone, triple]): IAdded => ({
      bone,
      angles: [read(triple[0]), read(triple[1]), read(triple[2])],
    }),
  );
}
