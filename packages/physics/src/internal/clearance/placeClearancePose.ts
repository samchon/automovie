import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";

/** Place all links at one point of the domain and tell whether the pose is admitted. */
export function placeClearancePose(
  walk: IClearanceWalk,
  at: Float64Array,
): IClearancePose {
  const { props, links, closed, open } = walk;
  const places: Float64Array = new Float64Array(7 * links.length);
  props.place(at, places);
  const loops: number[] = [];
  let counts: boolean = props.empty === undefined || !props.empty(at, at);
  for (let index: number = 0; counts && index < closed.length; ++index) {
    const distance: number = closed[index]!.read!(places);
    loops.push(distance);
    counts = Math.abs(distance) <= open;
  }
  walk.met ||= counts;
  return { at, places, counts, loops };
}
