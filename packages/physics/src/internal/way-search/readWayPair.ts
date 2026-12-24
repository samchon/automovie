import type { IClearanceEnd } from "../clearance/IClearanceEnd";
import { readClearanceEnd } from "../clearance/readClearanceEnd";
import type { IWayPair } from "./IWayPair";
import type { IWaySearch } from "./IWaySearch";

/**
 * Read a pair at the pose that was placed last, as metres beyond its gap.
 *
 * @param enough Beyond this a lower bound will do.
 */
export function readWayPair(
  { props, places, work }: IWaySearch,
  { pair }: IWayPair,
  enough: number,
): IClearanceEnd {
  return readClearanceEnd(
    pair,
    { at: places, places, counts: false },
    enough,
    props.slack,
    work,
  );
}
