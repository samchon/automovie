import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPhotoSubject,
} from "../contracts";

import type { IPhotoFamily } from "./IPhotoFamily";
import type { IPhotoPreparedView } from "./IPhotoPreparedView";
import type { IPhotoRow } from "./IPhotoRow";
import type { IPhotoScale } from "./IPhotoScale";
import type { IPhotoSolution } from "./IPhotoSolution";
import { findPhotoLink } from "./findPhotoLink";
import { isPhotoLength } from "./isPhotoLength";
import { preparePhotoFamilyMeasure } from "./preparePhotoFamilyMeasure";
import { refusePhotoOverflow } from "./refusePhotoOverflow";
import type { solvePhotoMeasure } from "./solvePhotoMeasure";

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

  // Index each family's non-limit rows by view and map each field to its owning family and axis.
  const rowsByFamily: Map<IPhotoFamily, { readonly view: number; readonly row: IPhotoRow }[]> = new Map();
  const familiesByView: IPhotoFamily[][] = views.map((): IPhotoFamily[] => []);
  const fieldOwner: Map<string, { readonly family: IPhotoFamily; readonly axis: number }> = new Map();
  const multiFamilyFields: Set<string> = new Set();
  for (const [view, { rows: marked }] of views.entries()) {
    const viewFamilies: Set<IPhotoFamily> = new Set();
    for (const row of marked) {
      if (row.limit !== null) continue;
      const { family } = row;
      let list = rowsByFamily.get(family);
      if (list === undefined) {
        list = [];
        rowsByFamily.set(family, list);
        for (let axis: number = 0; axis < family.fields.length; ++axis) {
          const name: string = family.fields[axis]!;
          const existing = fieldOwner.get(name);
          if (existing === undefined) fieldOwner.set(name, { family, axis });
          else if (existing.family !== family) multiFamilyFields.add(name);
        }
      }
      list.push({ view, row });
      viewFamilies.add(family);
    }
    familiesByView[view] = [...viewFamilies];
  }

  // Track per-family scale revision so scaling rounds skip untouched families
  // and repeated queries on the same revision reuse one coupled decomposition.
  const familyRevision: Map<IPhotoFamily, number> = new Map();
  const bumpView = (view: number): void => {
    for (const family of familiesByView[view]!)
      familyRevision.set(family, (familyRevision.get(family) ?? 0) + 1);
  };
  for (let view: number = 0; view < scales.length; ++view)
    if (scales[view] !== null) bumpView(view);

  const familySolvers: Map<
    IPhotoFamily,
    Map<string, ReturnType<typeof preparePhotoFamilyMeasure>>
  > = new Map();

  function solve(
    field: string,
    except?: string,
  ): ReturnType<typeof solvePhotoMeasure> {
    if (multiFamilyFields.has(field)) {
      const rows: Parameters<typeof solvePhotoMeasure>[0][number][] = [];
      let axis: number = -1;
      for (const [view, { rows: marked }] of views.entries()) {
        const scale: IPhotoScale | null = scales[view]!;
        if (scale === null || (except !== undefined && scale.by === except))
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
      return axis < 0 ? null : preparePhotoFamilyMeasure(rows)(axis);
    }
    const owner = fieldOwner.get(field);
    if (owner === undefined) return null;
    const { family, axis } = owner;
    const revision: number = familyRevision.get(family) ?? 0;
    if (revision === 0) return null;
    const key: string = `${revision}|${except ?? ""}`;
    let cache = familySolvers.get(family);
    if (cache === undefined) {
      cache = new Map();
      familySolvers.set(family, cache);
    }
    let prepared = cache.get(key);
    if (prepared === undefined) {
      const rows: Parameters<typeof solvePhotoMeasure>[0][number][] = [];
      for (const { view, row } of rowsByFamily.get(family)!) {
        const scale: IPhotoScale | null = scales[view]!;
        if (scale === null || (except !== undefined && scale.by === except))
          continue;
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
      prepared = preparePhotoFamilyMeasure(rows);
      cache.set(key, prepared);
    }
    return prepared(axis);
  }

  const triedRevision: Map<string, number> = new Map();
  for (let moved: boolean = true; moved; ) {
    moved = false;
    for (const field of order) {
      if (!links.has(field)) {
        const owner = multiFamilyFields.has(field) ? undefined : fieldOwner.get(field);
        if (owner !== undefined) {
          const rev: number = familyRevision.get(owner.family) ?? 0;
          if (rev === 0 || triedRevision.get(field) === rev) continue;
          triedRevision.set(field, rev);
        }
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
        bumpView(view);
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
