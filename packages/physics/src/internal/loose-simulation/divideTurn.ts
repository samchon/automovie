import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILooseRelation } from "./ILooseRelation";

/**
 * Tell which value one part of a divided turn has to have.
 *
 * All parts go from their rest by their shares of one turn. A part that would leave its range stays at
 * its bound, and the others take up the rest. So the part that leads is one with room left, and of
 * these the one with the greatest share.
 *
 * @param members The parts.
 * @param shares Their shares.
 * @param slot Which part is asked, counted without the one that leads.
 */
export function divideTurn(
  rig: IAutoMovieResolvedRig,
  members: readonly number[],
  shares: readonly number[],
  values: Float64Array,
  slot: number,
): ILooseRelation.IReading {
  const parts = members.map((coordinate, member) => {
    const { least, most }: AutoMovieGeometryRigRoomOperations.IRigRoom = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
    return {
      coordinate,
      share: shares[member],
      rest: rig.coordinates[coordinate].rest,
      least,
      most,
      free: values[coordinate] > least && values[coordinate] < most,
    };
  });
  const lead = parts.reduce(
    (best, one) => ((one.free && !best.free) || (one.free === best.free && one.share > best.share)
      ? one
      : best),
  );
  const own = parts.filter((one) => one !== lead)[slot];
  const ratio: number = own.share / lead.share;
  const wanted: number = own.rest +
    ratio * (values[lead.coordinate] -
    lead.rest);
  const value: number = Math.min(Math.max(wanted, own.least), own.most);
  return {
    follower: own.coordinate,
    value,
    slopes: [
      { coordinate: lead.coordinate, slope: value === wanted ? ratio : 0 },
    ],
  };
}
