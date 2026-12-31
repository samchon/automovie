import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILoosePose } from "./ILoosePose";
import type { ILooseRelation } from "./ILooseRelation";
import { chooseFollower } from "./chooseFollower";
import { divideTurn } from "./divideTurn";

/**
 * List what always holds between the coordinates of a body, where a loose one takes part.
 *
 * A coupling gives one coordinate from others, and a share with stated parts gives each part from
 * the one that has the most room. A sum with a range, a latch and a tie that binds for a while or one way give nothing, and
 * are no relations.
 *
 * @param pose Number of the pose.
 */
export function prepareRelations(
  { rig, numbers }: Pick<ILoosePose, "rig" | "numbers">,
  pose: number,
): readonly ILooseRelation[] {
  function isLoose(coordinate: number): boolean {
    return numbers[coordinate] >= 0;
  }
  const couplings: readonly ILooseRelation[] = rig.couplings.flatMap(
    (coupling: AutoMovieGeometryRigRoomOperations.RigCoupling): readonly ILooseRelation[] => {
      const follower: number | null = chooseFollower(coupling, isLoose);
      if (follower === null) return [];
      const leaders: readonly number[] = AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower);
      if (!isLoose(follower) && !leaders.some(isLoose)) return [];
      return [
        {
          pose,
          coordinates: [follower, ...leaders],
          bears: "holds" in coupling && coupling.holds !== undefined && isLoose(follower),
          read: (values, step) => {
            const { value, slopes }: AutoMovieGeometryRigRoomOperations.IRigFollow = AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values, step)!;
            return {
              follower,
              value,
              slopes: slopes.map(({ leader, falling, growing }) => ({
                coordinate: leader,
                slope: step[leader] < 0 ? falling : growing,
              })),
            };
          },
        },
      ];
    },
  );
  const shares: readonly ILooseRelation[] = rig.shares.flatMap((
    { coordinates, shares: stated }: IAutoMovieResolvedRig.IShare,
  ): readonly ILooseRelation[] => {
    if (stated === null) return [];
    const members: readonly number[] = [...coordinates.keys()].filter((
      member,
    ) => isLoose(coordinates[member]) && stated[member] > 0);
    const own: readonly number[] = members.map((member) => coordinates[member]);
    // One part alone has nobody to divide with.
    return own.slice(1).map((_, slot): ILooseRelation => ({
      pose, coordinates: own, bears: false, read: (values) => divideTurn(rig, own, members.map((
        member,
      ) => stated[member]), values, slot),
    }));
  });
  return [...couplings, ...shares];
}
