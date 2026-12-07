import { AutoMovieEngineBoneIndex } from "@automovie/engine";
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
      out[AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone]] = i;
    },
  );
  return out;
}
