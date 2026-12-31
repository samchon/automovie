import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";

import type { IInspectorPickEntry } from "./IInspectorPickEntry";
import { prepareQuantitySeries } from "./prepareQuantitySeries";

/**
 * Describe the points a request picks for the inspector, with the hits listed
 * under each in the panel.
 *
 * Each point has the 1-based order its marker shows on the picture. Its hits are
 * those of the reported pick at the same order when that pick asked the same
 * point, nearest first; null otherwise, as while playing, when nothing is
 * picked. A hit lists every attribute it carries, one a line, without knowing
 * any, then whether it draws opaque, its view depth and its world point.
 *
 * @param points The points the request picks.
 * @param picks What the last paused picture answers of them.
 * @param pixels Metres one pixel of the picture spans at each hit of each pick,
 *   which places are rounded to; six significant digits where it is unknown.
 */
export function describeInspectorPicks(
  points: readonly IAutoMovieInspectionPickPoint[],
  picks: readonly IAutoMovieInspectionPick[],
  pixels: readonly (readonly number[])[],
): IInspectorPickEntry[] {
  let prepare: ReturnType<typeof prepareQuantitySeries> | undefined;
  return points.map(
    (
      point: IAutoMovieInspectionPickPoint,
      index: number,
    ): IInspectorPickEntry => {
      const asked: IAutoMovieInspectionPick | undefined = picks[index];
      const pick: IAutoMovieInspectionPick | null =
        asked?.point.u === point.u && asked.point.v === point.v ? asked : null;
      return {
        label: String(index + 1),
        point: `u ${point.u}, v ${point.v}`,
        hits:
          pick?.hits.map((hit: IAutoMovieInspectionPickHit, order: number) => {
            prepare ??= prepareQuantitySeries();
            return {
              path: hit.path || "(root)",
              rows: describeHit(hit, pixels[index]?.[order], prepare),
            };
          }) ?? null,
        skipped: [...(pick?.skipped ?? [])],
        failures: (pick?.failures ?? []).map(
          ({
            describer,
            path,
            message,
          }: IAutoMovieInspectionPick.IFailure): string =>
            `${describer} could not tell of ${path || "(root)"}: ${message}`,
        ),
      };
    },
  );
}

function describeHit(
  hit: IAutoMovieInspectionPickHit,
  pixel: number | undefined,
  prepare: ReturnType<typeof prepareQuantitySeries>,
): string[] {
  const { x, y, z }: IAutoMovieInspectionPickHit["point"] = hit.point;
  const place: (value: number) => string = prepare({
    unit: "m",
    resolution: pixel,
  });
  return [
    ...hit.attributes.map(
      ({
        label,
        value,
        unit,
        resolution,
      }: IAutoMovieInspectionPickHit.IAttribute): string =>
        `${label} ${
          typeof value === "number"
            ? prepare({ unit, resolution })(value)
            : unit === undefined
              ? value
              : `${value} ${unit}`
        }`,
    ),
    hit.opaque ? "opaque" : "see-through",
    `depth ${place(hit.depth)}`,
    `at (${place(x)}, ${place(y)}, ${place(z)})`,
  ];
}
