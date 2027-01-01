import type { ITurnedHulls } from "./ITurnedHulls";
import { projectCorner } from "./projectCorner";

/** Turn all corners of a hull into an anchor link once per pose, for every direction that reads them. */
export function turnHull(
  turned: ITurnedHulls,
  places: Float64Array,
  link: number,
  anchor: number,
  hull: Float64Array,
): Float64Array {
  let hulls = turned.get(places);
  if (hulls === undefined) turned.set(places, (hulls = new Map()));
  let links = hulls.get(hull);
  if (links === undefined) hulls.set(hull, (links = new Map()));
  let anchors = links.get(link);
  if (anchors === undefined) links.set(link, (anchors = new Map()));
  let corners: Float64Array | undefined = anchors.get(anchor);
  if (corners === undefined) {
    corners = new Float64Array(hull.length + hull.length / 4);
    const one: Float64Array = new Float64Array(3);
    for (let at: number = 0; at < hull.length; at += 4) {
      const scale: number = projectCorner(places, 7 * link, 7 * anchor, hull, at, one);
      corners.set(one, at);
      corners[at + 3] = scale;
      corners[hull.length + at / 4] = hull[at + 3]!;
    }
    anchors.set(anchor, corners);
  }
  return corners;
}
