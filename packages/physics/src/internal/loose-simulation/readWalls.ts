import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { ILooseCase } from "./ILooseCase";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRoom } from "./ILooseRoom";
import { placeLooseLinks } from "./placeLooseLinks";
import { readPairs } from "./readPairs";
import { readRoom } from "./readRoom";

/**
 * Read how far points of sheets and volumes are from solids, only where they may be nearer than some metres.
 *
 * What was read at an earlier step tells of most of them that they are not, by the way that they have gone since.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param near Metres beyond which nobody asks for a distance.
 * @param room What was read before. It is written.
 */
export function readWalls(
  one: ILooseCase,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  states: Float64Array,
  second: number,
  near: number,
  room: ILooseRoom,
): IWalls {
  if (!one.links || pairs.length === 0) return { pairs: [], readings: [] };
  const poses: Float64Array = placeLooseLinks(one, places, states, second);
  const here: Float64Array = new Float64Array(3);
  const close: ILoosePair[] = [];
  for (const pair of pairs) {
    const { item, solid, slot } = pair;
    if (readRoom(room, slot, poses, solid, places, item, here) >= near)
      continue;
    room.spots.set(here, 3 * slot);
    close.push(pair);
  }
  const readings: IWalls["readings"] = readPairs(
    one,
    close,
    places,
    states,
    second,
    near,
  );
  for (const [index, { slot }] of close.entries()) {
    const { distance, exact } = readings[index];
    // One that is only bounded may be nearer than it says.
    room.gaps[slot] = exact || distance >= near ? distance : -Infinity;
  }
  return { pairs: close, readings };
}

/** What may touch, with its distances. */
interface IWalls {
  readonly pairs: readonly ILoosePair[];
  readonly readings: readonly AutoMoviePhysicsClearanceReading.IReading[];
}
