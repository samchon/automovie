import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";

/**
 * By the bone's index, the place of its segment in a profile; none for a bone
 * without one.
 */
export function places(
  profile: IAutoMoviePhysicalProfile,
): readonly (number | undefined)[] {
  const out: (number | undefined)[] = [];
  profile.segments.forEach(
    ({ bone }: IAutoMoviePhysicalSegment, i: number): void => {
      out[AutoMovieCoreBoneIndex[bone as AutoMovieHumanoidBone]] = i;
    },
  );
  return out;
}
