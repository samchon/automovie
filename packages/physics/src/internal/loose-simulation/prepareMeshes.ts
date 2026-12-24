import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseVolume } from "./ILooseVolume";
import { labelPieces } from "./labelPieces";
import { readFabric } from "./readFabric";

/** Share by which a stated shear may differ from the one that counts through rounding. */
const SAME: number = 1 / 1_048_576;

/** The four sides of a tetrahedron whose corners turn as a right hand does, each seen from outside. */
const SIDES: readonly (readonly [number, number, number])[] = [
  [0, 2, 1],
  [0, 1, 3],
  [1, 2, 3],
  [2, 0, 3],
];

/**
 * Prepare the sheets and volumes of a request for the small steps.
 *
 * @param matters Everything that is made of points and moved, the cords first.
 * @param pieces Two points of each piece of a cord.
 * @returns `null` without any.
 */
export function prepareMeshes(
  report: IFindingReport,
  matters: readonly ILooseMatter[],
  pieces: readonly number[],
): ILooseMeshes | null {
  const count: number = matters.reduce((sum, matter) => sum + matter.count, 0);
  const sheets: ILooseMeshes.ISheet[] = [];
  const volumes: ILooseMeshes.IVolume[] = [];
  const facets: number[] = [];
  const areas: Float64Array = new Float64Array(count);
  const groups: { readonly points: readonly number[]; readonly damping: number }[] = [];
  let wear: number = 0;
  for (const [number, matter] of matters.entries()) {
    const { declared, first, mesh: { cells, parents } } = matter;
    if (declared.type === "cord") continue;
    const width: number = declared.type === "sheet" ? 3 : 4;
    const pieces: Map<number, number[]> = new Map();
    for (
      const [point, label] of
      labelPieces(cells, width, matter.count).entries()
    )
      pieces.set(label, [...(pieces.get(label) ?? []), first + point]);
    for (const points of pieces.values())
      groups.push({ points, damping: declared.damping ?? 0 });
    if (isSheet(matter)) {
      checkFabrics(report, matter);
      sheets.push({
        matter: number,
        sheet: matter,
        fabrics: Array.from(parents, (cell) => readFabric(matter.sheet, cell)),
        wear,
      });
      wear += 3 * parents.length;
      for (let cell: number = 0; cell < parents.length; ++cell)
        if (matter.areas[cell] > 0)
          facets.push(first + cells[3 * cell], first + cells[3 * cell + 1], first + cells[3 * cell + 2]);
    } else if (isVolume(matter)) {
      volumes.push({ matter: number, volume: matter, wear });
      wear += 9 * parents.length;
      facets.push(...wrapVolume(matter));
    }
  }
  if (sheets.length + volumes.length === 0) return null;

  const rest: Float64Array = Float64Array.from(
    matters.flatMap((matter) => [...matter.rest]),
  );
  const edges: Map<number, readonly [number, number]> = new Map();
  for (let at: number = 0; at < facets.length; at += 3) {
    const corners: readonly number[] = facets.slice(at, at + 3);
    const [u, v]: readonly (readonly number[])[] = [1, 2].map((corner) =>
      [0, 1, 2].map(
        (axis) => rest[3 * corners[corner] + axis] - rest[3 * corners[0] + axis],
      ),
    );
    const twice: number = Math.sqrt(
      (u[1] * v[2] - u[2] * v[1]) ** 2 + (u[2] * v[0] - u[0] * v[2]) ** 2 + (u[0] * v[1] - u[1] * v[0]) ** 2,
    );
    for (const [corner, point] of corners.entries()) {
      areas[point] += twice / 6;
      const next: number = corners[(corner + 1) % 3];
      const [a, b]: readonly [number, number] = [
        Math.min(point, next),
        Math.max(point, next),
      ];
      edges.set(a * count + b, [a, b]);
    }
  }
  return {
    sheets,
    volumes,
    areas,
    groups,
    wear,
    facets: Uint32Array.from(facets),
    edges: Uint32Array.from([...[...edges.values()].flat(), ...pieces]),
    points: Uint32Array.from([...new Set([...facets, ...pieces])]).sort(),
  };
}

function isSheet(matter: ILooseMatter): matter is ILooseSheet {
  return "sheet" in matter;
}

function isVolume(matter: ILooseMatter): matter is ILooseVolume {
  return "volume" in matter;
}

/** List the triangles around a volume, seen from outside: the sides that belong to one tetrahedron alone. */
function wrapVolume(
  { first, mesh: { cells, parents }, rest, sizes }: ILooseVolume,
): readonly number[] {
  const sides: Map<string, readonly number[] | null> = new Map();
  for (let cell: number = 0; cell < parents.length; ++cell) {
    if (!(sizes[cell] > 0)) continue;
    const corners: readonly number[] = [
      ...cells.subarray(4 * cell, 4 * cell + 4),
    ];
    const [u, v, w]: readonly (readonly number[])[] = [1, 2, 3].map((corner) =>
      [0, 1, 2].map(
        (axis) => rest[3 * corners[corner] + axis] - rest[3 * corners[0] + axis],
      ),
    );
    const right: boolean = u[0] * (v[1] * w[2] -
      v[2] * w[1]) + u[1] * (v[2] * w[0] -
      v[0] * w[2]) + u[2] * (v[0] * w[1] -
      v[1] * w[0]) >
      0;
    for (const [a, b, c] of SIDES) {
      const own: readonly number[] = (right ? [a, b, c] : [a, c, b]).map(
        (corner) => first + corners[corner],
      );
      const key: string = [...own].sort((x, y) => x - y).join("/");
      sides.set(key, sides.has(key) ? null : own);
    }
  }
  return [...sides.values()].flatMap((side) => side ?? []);
}

/** Tell where a sheet that is alike in all directions states a shear that no such matter has. */
function checkFabrics(
  report: IFindingReport,
  { part: { body, loose }, sheet }: ILooseSheet,
): void {
  const { id, triangles } = sheet;
  const runs: readonly IAutoMovieRigLooseSheet.IPanel[] = [
    { from: 0, count: triangles.length / 3 },
    ...(sheet.panels ?? []),
  ];
  for (const { from, count } of runs) {
    // Of the sheet itself only what lies in no run counts.
    const cell: number | undefined = count === triangles.length / 3
      ? Array.from({ length: count }, (_, k) => k).find(
          (k) => !sheet.panels?.some((run) => k >= run.from && k < run.from + run.count),
        )
      : from;
    if (cell === undefined || cell >= triangles.length / 3) continue;
    const { stretch, shear, contraction } = readFabric(sheet, cell);
    const run: IAutoMovieRigLooseSheet.IPanel | undefined = sheet.panels?.find(
      (one) => cell >= one.from && cell < one.from + one.count,
    );
    const stated: number | null = run?.shear !== undefined
      ? run.shear
      : sheet.shear;
    if (
      contraction === null ||
      stated === shear ||
      (stated !== null &&
      shear !== null &&
      Math.abs(stated - shear) <= SAME * shear)
    )
      continue;
    report.tell(
      "conflict",
      [body, loose!, cell, ...(stated === null ? [] : [stated])],
      stretch === null
        ? "null, as the stretch"
        : `a shear from ${stretch / 3} to ${stretch / 2}`,
      `Sheet "${id}" of body ${body} is alike in all directions from triangle ${cell} on, and its shear of ${stated} does not fit its stretch of ${stretch}. A shear of ${shear} is taken.`,
      "State a shear from a third to a half of the stretch, or the threads of the cloth.",
    );
  }
}
