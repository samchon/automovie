import type { IClearancePose } from "./IClearancePose";
import type { IClearanceWalk } from "./IClearanceWalk";
import { LOOP_CLOSURE } from "./LOOP_CLOSURE";
import { readLoopSize } from "./readLoopSize";

/** Place all links at one point of the domain and tell whether the pose is admitted. */
export function placeClearancePose(walk: IClearanceWalk, at: Float64Array, scratch: Float64Array): IClearancePose {
  const { props, links, closed } = walk;
  const places: Float64Array = new Float64Array(7 * links.length);
  props.place(at, places);
  const empty: boolean = props.empty !== undefined && props.empty(at, at);
  const counts: boolean = !empty && closed.every((loop) => Math.abs(loop.read!(places)) <= LOOP_CLOSURE * readLoopSize(loop, places, scratch));
  walk.met ||= counts;
  return { at, places, counts };
}
