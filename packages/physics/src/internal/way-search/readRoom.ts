import type { IWaySearch } from "./IWaySearch";

/**
 * Read the least and the greatest departure of each freedom at a share of the interval.
 *
 * No departure at all always stands within them. Where the declared way itself is out
 * of its range, this search does not mend it.
 */
export function readRoom({ props }: IWaySearch, share: number): Float64Array {
  const room: Float64Array = new Float64Array(2 * props.freedoms.length);
  const { start, end } = props.interval;
  props.room(start + (end - start) * share, room);
  return room.map((bound, at) =>
    at % 2 === 0 ? Math.min(bound, 0) : Math.max(bound, 0),
  );
}
