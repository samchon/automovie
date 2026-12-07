import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import type { IHumanSimulationMember } from "../IHumanSimulationMember";
import type { IColliders } from "./IColliders";
import type { IGripping } from "./IGripping";

/**
 * The colliders of a performer's segment at a step that `keep` admits by the
 * bone each came from.
 */
export function colliders(
  { member, places }: IGripping,
  bone: AutoMovieHumanoidBone,
  step: number,
  keep: (rider: number) => boolean,
): IColliders {
  const { profile, riders, targets }: IHumanSimulationMember = member;
  const place: number = places[AutoMovieEngineBoneIndex[bone]]!;
  const own: readonly number[] = riders[place]!;
  return {
    pose: targets[step]![bone]!,
    shapes: profile.segments[place]!.shapes.filter(
      (
        _shape: IAutoMoviePhysicalProfile["segments"][number]["shapes"][number],
        i: number,
      ): boolean => keep(own[i]!),
    ),
  };
}
