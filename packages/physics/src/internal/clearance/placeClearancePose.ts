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
  let counts: boolean = !empty;
  let loops: Float64Array | undefined;
  if (closed.length > 0) {
    loops = new Float64Array(closed.length).fill(NaN);
    if (!empty) {
      for (let i: number = 0; i < closed.length; ++i) {
        const raw: number = closed[i]!.read!(places);
        loops[i] = Number.isFinite(raw) ? raw : -Infinity;
        if (!(Math.abs(raw) <= open)) {
          counts = false;
          break;
        }
      }
    }
  }
  walk.met ||= counts;
  return loops !== undefined
    ? { at, places, counts, loops }
    : { at, places, counts };
}
