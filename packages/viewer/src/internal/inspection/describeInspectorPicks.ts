import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";

import type { IInspectorPickEntry } from "./IInspectorPickEntry";
import { formatQuantity } from "./formatQuantity";

/**
 * Describe the points a request picks for the inspector: where each is marked
 * on the picture and the hits listed under it in the panel.
 *
 * Each point is marked by its 1-based order at its fractions of the picture, so
 * the marker sits on the pixel it names at any canvas size. Its hits are those
 * of the reported pick at the same order when that pick asked the same point,
 * nearest first; null otherwise, as while playing, when nothing is picked. A hit
 * lists every attribute it carries, one a line, without knowing any, then
 * whether it draws opaque, its view depth and its world point.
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
      const asked: IAutoMovieInspectionPick | undefined = picks[index];
      const pick: IAutoMovieInspectionPick | null =
        asked?.point.u === point.u && asked.point.v === point.v ? asked : null;
      return {
        label: String(index + 1),
        left: `${point.u * 100}%`,
        top: `${point.v * 100}%`,
        point: `u ${point.u}, v ${point.v}`,
        hits:
          pick?.hits.map((hit: IAutoMovieInspectionPickHit) => ({
            path: hit.path || "(root)",
            rows: describeHit(hit),
          })) ?? null,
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

/**
 * Smallest step a place under a pick is read in, metres. A person reads where
 * the point lies; its exact place is the hit's surface point.
 */
const PLACE_STEP: number = 0.001;

function describeHit(hit: IAutoMovieInspectionPickHit): string[] {
  const { x, y, z }: IAutoMovieInspectionPickHit["point"] = hit.point;
  function place(value: number): string {
    return formatQuantity(value, { unit: "m", resolution: PLACE_STEP });
  }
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
            ? formatQuantity(value, { unit, resolution })
            : unit === undefined
              ? value
              : `${value} ${unit}`
        }`,
    ),
    hit.opaque ? "opaque" : "see-through",
    `depth ${place(hit.depth)}`,
    `at (${[x, y, z].map(place).join(", ")})`,
  ];
}
