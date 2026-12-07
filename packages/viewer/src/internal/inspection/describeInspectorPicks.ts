import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";

import type { IInspectorPickEntry } from "./IInspectorPickEntry";

/**
 * Describe the points a request picks for the inspector: where each is marked
 * on the picture and the hits listed under it in the panel.
 *
 * Each point is marked by its 1-based order at its fractions of the picture, so
 * the marker sits on the pixel it names at any canvas size. Its hits are those
 * of the reported pick at the same order when that pick asked the same point,
 * one line each, nearest first; null otherwise, as while playing, when nothing
 * is picked. A hit's line gives its path, node, dominant bone with its weight,
 * material name and type, whether it draws opaque, its view depth in metres and
 * its world point, to the thousandth.
 */
export function describeInspectorPicks(
  points: readonly IAutoMovieInspectionPickPoint[],
  picks: readonly IAutoMovieInspectionPick[],
): IInspectorPickEntry[] {
  return points.map(
    (
      point: IAutoMovieInspectionPickPoint,
      index: number,
    ): IInspectorPickEntry => {
      const pick: IAutoMovieInspectionPick | undefined = picks[index];
      const answered: boolean =
        pick !== undefined &&
        pick.point.u === point.u &&
        pick.point.v === point.v;
      return {
        label: String(index + 1),
        left: `${point.u * 100}%`,
        top: `${point.v * 100}%`,
        point: `u ${point.u}, v ${point.v}`,
        hits: answered ? pick.hits.map(describeHit) : null,
        skipped: answered ? [...pick.skipped] : [],
      };
    },
  );
}

/**
 * One hit as one line of the panel.
 */
function describeHit(hit: IAutoMovieInspectionPickHit): string {
  return [
    hit.path || "(root)",
    `node ${hit.node || "(root)"}`,
    ...(hit.bone === null
      ? []
      : [`bone ${hit.bone.name} ${round(hit.bone.weight)}`]),
    `material ${hit.material ?? "(unnamed)"} ${hit.materialType}`,
    hit.opaque ? "opaque" : "see-through",
    `depth ${round(hit.depth)} m`,
    `at ${round(hit.point.x)}, ${round(hit.point.y)}, ${round(hit.point.z)}`,
  ].join(" · ");
}

/**
 * A value to the thousandth in its shortest form, so a rounding residue such
 * as -1e-17 reads 0.
 */
function round(value: number): string {
  return String(Number(value.toFixed(3)));
}
