import type { IWayRun } from "./IWayRun";
import type { IWaySearch } from "./IWaySearch";

/**
 * Read the least and the greatest departure that each freedom has at every second of a run.
 *
 * No departure at all always stands within them. Where the declared way itself is out of its
 * range, this search does not mend it.
 */
export function readRoom(
  { ease, props, seconds }: IWaySearch,
  { from, to }: IWayRun,
): Float64Array {
  const room: Float64Array = Float64Array.from(
    { length: 2 * ease.length },
    (_, at) => (at % 2 === 0 ? -Infinity : Infinity),
  );
  const own: Float64Array = new Float64Array(room.length);
  for (const second of seconds.slice(from, to + 1)) {
    props.room(second, own);
    for (const [at, bound] of own.entries())
      room[at] = at % 2 === 0
        ? Math.max(room[at]!, Math.min(bound, 0))
        : Math.min(room[at]!, Math.max(bound, 0));
  }
  return room;
}
