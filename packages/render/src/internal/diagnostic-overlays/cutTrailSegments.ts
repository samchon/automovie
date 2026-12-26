import type * as THREE from "three";

import type { IInspectionTrailSegment } from "./IInspectionTrailSegment";
import type { ITrailMoment } from "./ITrailMoment";
import type { ITrailPlace } from "./ITrailPlace";
import { compatibleRemount } from "./compatibleRemount";

/**
 * Cut the places of one path into continuous segments. A missing place, a
 * break of the playback and a change of what the object does or rests on end
 * a segment. Another object or ancestor ends it unless a declared handoff
 * joins the two inside one occurrence.
 *
 * @param moments The sampled moments in time order.
 * @param breaks Whether the playback breaks before each of them.
 */
export function cutTrailSegments(
  path: string,
  times: readonly number[],
  moments: readonly ITrailMoment[],
  breaks: readonly boolean[],
): IInspectionTrailSegment[] {
  const segments: IInspectionTrailSegment[] = [];
  let active: IInspectionTrailSegment | undefined;
  let previous: ITrailPlace | undefined;
  for (const [k, { scope, places }] of moments.entries()) {
    const place: ITrailPlace | undefined = places.get(path);
    if (place === undefined) {
      active = undefined;
      previous = undefined;
      continue;
    }
    if (
      active !== undefined &&
      previous !== undefined &&
      (breaks[k]! ||
        previous.reading?.segment !== place.reading?.segment ||
        previous.reading?.supportFrame !== place.reading?.supportFrame ||
        (remounted(previous, place) &&
          (scope === null ||
            !compatibleRemount(
              active.positions,
              place.origin,
              previous.reading,
              place.reading,
            ))))
    )
      active = undefined;
    if (active === undefined) {
      active = { times: [], positions: [], reads: [] };
      segments.push(active);
    }
    previous = place;
    active.times.push(times[k]!);
    active.positions.push(place.origin.x, place.origin.y, place.origin.z);
    if (place.reading !== undefined) active.reads.push(place.reading);
  }
  return segments;
}

/** Whether another object, or the same one under other ancestors, stands there. */
function remounted(before: ITrailPlace, after: ITrailPlace): boolean {
  return (
    before.object !== after.object ||
    before.parents.length !== after.parents.length ||
    before.parents.some(
      (parent: THREE.Object3D, k: number): boolean =>
        parent !== after.parents[k],
    )
  );
}
