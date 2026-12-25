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
  const empty: boolean = props.empty !== undefined && props.empty(at, at);
  const counts: boolean = !empty &&
    closed.every((loop) => Math.abs(loop.read!(places)) <= open);
  walk.met ||= counts;
  return { at, places, counts };
}
