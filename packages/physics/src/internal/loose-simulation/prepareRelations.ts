import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILoosePose } from "./ILoosePose";
import type { ILooseRelation } from "./ILooseRelation";
import { divideTurn } from "./divideTurn";

/**
 * List what always holds between the coordinates of a body, where a loose one takes part.
 *
 * A coupling gives one coordinate from others, and a share with stated parts gives each part from
 * the one that has the most room. A sum with a range and a latch give nothing, and are no relations.
 *
 * @param pose Number of the pose.
 */
export function prepareRelations(
  { rig, numbers }: ILoosePose,
  pose: number,
): readonly ILooseRelation[] {
  function isLoose(coordinate: number): boolean {
    return numbers[coordinate] >= 0;
  }
  const couplings: readonly ILooseRelation[] = rig.couplings.flatMap(
    (coupling: Room.RigCoupling): readonly ILooseRelation[] => {
      const follower: number | null = chooseFollower(coupling, isLoose);
      if (follower === null) return [];
      const leaders: readonly number[] = Room.leadersOf(coupling, follower);
      if (!isLoose(follower) && !leaders.some(isLoose)) return [];
      return [
        {
          pose,
          coordinates: [follower, ...leaders],
          bears: "holds" in coupling && coupling.holds !== undefined && isLoose(follower),
          read: (values, step) => {
            const { value, slopes }: Room.IRigFollow = Room.followerOf(rig, coupling, follower, values, step)!;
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

/** The coordinate that a coupling gives: the one whose load it bears, else a loose one of a sum with the greatest factor. */
function chooseFollower(
  coupling: Room.RigCoupling,
  isLoose: (coordinate: number) => boolean,
): number | null {
  const able: readonly number[] = Room.followersOf(coupling);
  if (able.length === 0) return null;
  if (coupling.type !== "sum") return able[0];
  if (coupling.holds !== undefined && able.includes(coupling.holds))
    return coupling.holds;
  const { coordinates, factors } = coupling;
  function sizeOf(coordinate: number): number {
    return Math.abs(factors[coordinates.indexOf(coordinate)]);
  }
  return able.filter(isLoose).reduce<number | null>(
    (best, one) => (best === null || sizeOf(one) > sizeOf(best) ? one : best),
    null,
  );
}
