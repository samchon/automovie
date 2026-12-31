import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseFold } from "./ILooseFold";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseShapes } from "./ILooseShapes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseVolume } from "./ILooseVolume";
import { clampSheet } from "./clampSheet";
import { drawFacet } from "./drawFacet";
import { foldFacets } from "./foldFacets";
import { isLaidFlat } from "./isLaidFlat";
import { layFacets } from "./layFacets";
import { listHeldCells } from "./listHeldCells";
import { namesPart } from "./namesPart";
import { pairFacets } from "./pairFacets";
import { prepareVolume } from "./prepareVolume";
import { readFoldOpening } from "./readFoldOpening";
import { readThread } from "./readThread";
import { slopeFacets } from "./slopeFacets";
import { squared } from "./squared";

/**
 * Read the sheets and volumes at the rest shape that they have at a second.
 *
 * A thread stays along the same matter, so it goes to where the new shape carries it. A sheet of flat
 * pieces goes evenly from their lengths and folds to the new shape, and is then one of that shape
 * alone. A cell that has no extent in the new shape keeps its old one.
 *
 * A sheet bends otherwise beside triangles that something holds by all corners, so its curvatures also depend on
 * what is held. Every solver reads them from here.
 *
 * @param base Rest places of all points at a second.
 * @param kept What the request has of its shapes. It is written, so the next span makes no shape again that stays.
 * @param led Whether something carries each point of the request. None is carried without a list.
 */
export function shapeMeshes(
  { props: { changes }, rest, report, meshes }: ILooseCase,
  base: (second: number) => Float64Array,
  kept: ILooseShapes = { laid: new Map(), clamped: new Map(), last: null },
  led: readonly boolean[] = [],
): (
  second: number,
) => ILooseMeshShape {
  const declared: ILooseMeshShape = {
    sheets: meshes!.sheets.map(({ sheet }) => sheet),
    volumes: meshes!.volumes.map(({ volume }) => volume),
  };
  const { laid, clamped } = kept;
  // Spans that hold the same points share one list, so that equal shapes are found again by it.
  const holds: readonly boolean[] = kept.last && isSame(kept.last.led, led) ? kept.last.led : led;
  /** What this span read last. Another span may have other rest places at the same second. */
  let last: { readonly second: number; readonly shape: ILooseMeshShape } | null = null;
  /** Share of the way to a new shape that is done, 1 behind it. */
  function shareAt({ part }: ILooseMatter, second: number): number {
    const change = changes.find(
      (one): one is AutoMoviePhysicsLooseSimulation.IShaped => one.type === "shape" && namesPart([one.part], part) && second > one.during.start && second < one.during.end,
    );
    return change
      ? (second - change.during.start) / (change.during.end - change.during.start)
      : 1;
  }
  return (second) => {
    if (last && last.second === second) return last.shape;
    const now: Float64Array = base(second);
    // Behind a change the same places stand for every second.
    if (kept.last?.now === now && kept.last.led === holds) {
      last = { second, shape: kept.last.shape };
      return last.shape;
    }
    function placesOf({ first, count }: ILooseMatter): Float64Array | null {
      for (let k: number = 3 *
        first; k < 3 * (first +
        count); ++k)
        if (
        now[k] !==
        rest[k]
      )
        return now.subarray(3 * first, 3 * (first + count));
      return null;
    }
    const shape: ILooseMeshShape = {
      sheets: declared.sheets.map((sheet) => {
        const own: Float64Array | null = placesOf(sheet);
        const held: readonly boolean[] | null = listHeldCells(sheet, holds);
        if (!own) {
          if (!held) return sheet;
          const before = clamped.get(sheet);
          if (before && isSame(before.held, held)) return before.sheet;
          const made: ILooseSheet = clampSheet(sheet, held);
          clamped.set(sheet, { held, sheet: made });
          return made;
        }
        let old: ILooseShapes.ILaid | undefined = laid.get(sheet);
        if (!old) laid.set(sheet, old = {
          facets: layFacets(sheet.sheet, sheet),
          angles: new Map(sheet.folds.map(({ points, angle }) => [points.join(), angle])),
        });
        return shapeSheet(sheet, old, own, shareAt(sheet, second), held ?? undefined);
      }),
      volumes: declared.volumes.map((volume) => {
        const own: Float64Array | null = placesOf(volume);
        return own ? shapeVolume(volume, own) : volume;
      }),
    };
    last = { second, shape };
    kept.last = { now, led: holds, shape };
    return shape;
  };

  function shapeVolume(volume: ILooseVolume, now: Float64Array): ILooseVolume {
    const { sizes, slopes }: ILooseVolume = prepareVolume(
      report.open(),
      { ...volume, rest: now },
      volume.volume,
    );
    for (let cell: number = 0; cell < sizes.length; ++cell)
      if (sizes[cell] <= 0) {
        sizes[cell] = volume.sizes[cell];
        slopes.set(
          volume.slopes.subarray(12 * cell, 12 * cell + 12),
          12 * cell,
        );
      }
    return { ...volume, sizes, slopes };
  }
}

function isSame(one: readonly boolean[], other: readonly boolean[]): boolean {
  return one === other ||
    (one.length === other.length && one.every((value, at) => value === other[at]));
}

/** Give a sheet another rest shape. */
function shapeSheet(
  sheet: ILooseSheet,
  { facets: old, angles }: ILooseShapes.ILaid,
  now: Float64Array,
  share: number,
  held?: readonly boolean[],
): ILooseSheet {
  const { mesh, sheet: { flat: _flat, ...declared }, slopes, areas } = sheet;
  const pieces: number = isLaidFlat(sheet.sheet) ? share : 1;
  const laid: readonly ILooseFacet[] = layFacets(declared, { mesh, rest: now });
  const facets: readonly ILooseFacet[] = laid.map(
    (facet, cell) => (facet.area > 0
      ? pieces < 1
        ? layBetween(old[cell], facet, pieces)
        : facet
      : old[cell]),
  );
  const threads: readonly AutoMovieVector3Tuple[] = facets.map(
    ({ corners, area }, cell) => {
      if (area === 0) return [0, 0, 0];
      const [x, y, z] = drawFacet(
        Float64Array.from(corners.flat()),
        slopes,
        cell,
        [0, 1, 2],
      );
      const size: number = Math.sqrt(x * x + y * y + z * z);
      return [x / size, y / size, z / size];
    },
  );
  const bent = sheet.folds.length > 0
    ? foldFacets(
        laid,
        laid.map((facet, cell) => (facet === facets[cell]
          ? threads[cell]
          : readThread(facet, slopes, cell))),
        pairFacets(laid),
        false,
        undefined,
        held,
      )
    : null;
  /** The angle of a fold on its way from the old one, the short way across the closed state. */
  function bendTo({ points, angle }: ILooseFold): number {
    const from: number = angles.get(points.join()) ?? 0;
    return pieces < 1 ? from + pieces * readFoldOpening(angle, from) : angle;
  }
  return {
    ...sheet,
    slopes: slopeFacets(facets, threads),
    areas: Float64Array.from(facets, ({ area }, cell) => (areas[cell] > 0
      ? area
      : 0)),
    ...(bent ? { curvatures: bent.curvatures, folds: bent.folds.map((fold) => ({ ...fold, angle: bendTo(fold) })) } : {}),
    threads: sheet.threads.map((thread) => ({
      ...thread,
      lengths: thread.lengths.map((length, edge) => {
        const [a, b]: [number, number] = [
          3 * thread.points[edge],
          3 * thread.points[(edge + 1) % thread.points.length],
        ];
        const wanted: number = Math.sqrt(
          squared(now[b] - now[a]) + squared(now[b + 1] - now[a + 1]) + squared(now[b + 2] - now[a + 2]),
        );
        return wanted > 0 ? length + pieces * (wanted - length) : length;
      }),
    })),
  };
}

/** Lay a triangle whose sides are as long as a share of the way from one to another. */
function layBetween(
  from: ILooseFacet,
  to: ILooseFacet,
  share: number,
): ILooseFacet {
  const [long, wide, slant]: readonly number[] = [[0, 1], [0, 2], [1, 2]].map(
    ([a, b]) => {
      const [first, second]: readonly number[] = [from, to].map(({ corners }) =>
        Math.sqrt(
          [0, 1, 2].reduce(
            (sum, axis) => sum + squared(corners[b][axis] - corners[a][axis]),
            0,
          ),
        ),
      );
      return first + share * (second - first);
    },
  );
  const x: number = (long * long + wide * wide - slant * slant) / (2 * long);
  const y: number = Math.sqrt(Math.max(0, wide * wide - x * x));
  return {
    points: to.points,
    corners: [
      [0, 0, 0],
      [long, 0, 0],
      [x, y, 0],
    ],
    normal: y > 0 ? [0, 0, 1] : [0, 0, 0],
    area: (long * y) / 2,
  };
}
