import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
} from "@automovie/interface";

import type { IPhotoPreparedView } from "./IPhotoPreparedView";
import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoScale } from "./IPhotoScale";
import type { IPhotoSolution } from "./IPhotoSolution";
import { findPhotoLink } from "./findPhotoLink";
import { isPhotoLength } from "./isPhotoLength";
import { refusePhotoOverflow } from "./refusePhotoOverflow";
import { solvePhotoMeasure } from "./solvePhotoMeasure";

/**
 * Give each photo its scale.
 *
 * A photo's own reference comes first. Another photo takes the first measure
 * that is known and that it shows alone: a supplied one, or one read on the
 * photos scaled so far. A measure read once keeps its value, so no photo helps
 * to measure what scales it.
 */
export function scalePhotoViews(
  views: readonly IPhotoPreparedView[],
  subject: Pick<IAutoMovieRecoveryPhotoSubject, "scales">,
  known: Readonly<Record<string, number>>,
  errors: IAutoMovieRecoveryError.IAdmission[],
): IPhotoScales {
  const scales: (IPhotoScale | null)[] = views.map((
    { reference }: IPhotoPreparedView,
  ): IPhotoScale | null =>
    reference && {
      mmPerPixel: reference.length / reference.pixels, by: null, length: reference.length, pixels: reference.pixels,
      ends: new Map([["reference.first", -1], ["reference.last", 1]]), corrected: false,
    });
  const links: Map<string, IPhotoLink> = new Map(Object.entries(known).map((
    [field, value]: [string, number],
  ) =>
    [field, { value, supplied: true, solution: null }]));
  const order: string[] = [...new Set([...subject.scales, ...links.keys()])];
  const failed: Set<string> = new Set();
  function fail(path: string, value: number): void {
    if (!failed.has(path)) errors.push(refusePhotoOverflow(path, value));
    failed.add(path);
  }

  function solve(
    field: string,
    except?: string,
  ): ReturnType<typeof solvePhotoMeasure> {
    const rows: Parameters<typeof solvePhotoMeasure>[0][number][] = [];
    let axis: number = -1;
    for (const [view, { rows: marked }] of views.entries()) {
      const scale: IPhotoScale | null = scales[view]!;
      if (scale === null || (except !== undefined &&
        scale.by === except))
        continue;
      for (const row of marked) {
        const own: number = row.family.fields.indexOf(field);
        if (own < 0 || row.limit !== null) continue;
        axis = own;
        const length: number = row.pixels * scale.mmPerPixel;
        if (
          row.axis === null
            ? Math.abs(length) === Infinity
            : !isPhotoLength(length)
        ) {
          fail(row.path, length);
          continue;
        }
        rows.push({ row, view, length, corrected: scale.corrected });
      }
    }
    return axis < 0 ? null : solvePhotoMeasure(rows, axis);
  }

  for (let moved: boolean = true; moved; ) {
    moved = false;
    for (const field of order) {
      if (!links.has(field)) {
        const solution: ReturnType<typeof solvePhotoMeasure> = solve(field);
        if (solution === null || typeof solution === "string") continue;
        links.set(field, { value: solution.value, supplied: false, solution });
        moved = true;
      }
      const { value, solution } = links.get(field)!;
      for (const [view, { rows }] of views.entries()) {
        if (scales[view] !== null) continue;
        const row: IPhotoRow | null = findPhotoLink(rows, [field]);
        if (row === null || failed.has(row.path)) continue;
        const share: number = row.coefficients[row.axis!]!;
        const length: number = value * share;
        const mmPerPixel: number = length / row.pixels;
        if (!isPhotoLength(mmPerPixel)) {
          fail(row.path, mmPerPixel);
          continue;
        }
        scales[view] = {
          mmPerPixel, by: field, length, pixels: row.pixels, ends: row.ends,
          corrected: row.source === "corrected" ||
            (solution?.readings.some(({ source }): boolean => source === "corrected") ?? false),
        };
        moved = true;
      }
    }
  }
  return { scales, links, order, solve };
}

/** A measure that scales photos. */
interface IPhotoLink {
  readonly value: number;
  readonly supplied: boolean;
  /** Its readings when it was fixed. Empty for a supplied one. */
  readonly solution: IPhotoSolution | null;
}

/** Scales of the photos and the lengths of a family across the scaled ones. */
interface IPhotoScales {
  readonly scales: readonly (IPhotoScale | null)[];
  readonly links: ReadonlyMap<string, IPhotoLink>;
  /** Measures that can scale a photo, the preferred one first. */
  readonly order: readonly string[];
  solve(field: string, except?: string): ReturnType<typeof solvePhotoMeasure>;
}
