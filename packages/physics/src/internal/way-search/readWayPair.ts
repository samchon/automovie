import type { IClearanceEnd } from "../clearance/IClearanceEnd";
import { readClearanceEnd } from "../clearance/readClearanceEnd";
import type { IWaySearch } from "./IWaySearch";

/**
 * Read a pair at the pose that was placed last, as metres beyond its gap. Its points stand in
 * `work.best` then.
 *
 * @param enough Beyond this a lower bound will do.
 */
export function readWayPair(
  { pairs, places, slack, work, observer }: IWaySearch,
  index: number,
  enough: number,
): IClearanceEnd {
  observer?.debit("operations");
  return readClearanceEnd(
    pairs[index]!.pair,
    { at: places, places, counts: false, loops: [] },
    enough,
    slack,
    0,
    work,
  );
}
