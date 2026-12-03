import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";

/*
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
): describeInspectorPicks.IEntry[] {
  return points.map(
    (
      point: IAutoMovieInspectionPickPoint,
      index: number,
    ): describeInspectorPicks.IEntry => {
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

/*
 * Types of the pick description.
 */
export namespace describeInspectorPicks {
  /*
   * One picked point as the inspector shows it.
   */
  export interface IEntry {
    /*
     * The point's 1-based order, written on its marker.
     */
    label: string;

    /*
     * The marker's left offset as a CSS percentage of the picture's width.
     */
    left: string;

    /*
     * The marker's top offset as a CSS percentage of the picture's height.
     */
    top: string;

    /*
     * The point's fractions as written.
     */
    point: string;

    /*
     * One line per hit, nearest first; null while no pick answers the point.
     */
    hits: string[] | null;

    /*
     * Paths of drawn meshes the pick could not read.
     */
    skipped: string[];
  }
}

/*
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

/*
 * A value to the thousandth in its shortest form, so a rounding residue such
 * as -1e-17 reads 0.
 */
function round(value: number): string {
  return String(Number(value.toFixed(3)));
}
