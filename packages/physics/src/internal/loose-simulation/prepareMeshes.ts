import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseVolume } from "./ILooseVolume";
import { isLaidFlat } from "./isLaidFlat";
import { joinPoints } from "./joinPoints";
import { labelPieces } from "./labelPieces";
import { layCharts } from "./layCharts";
import { layFacets } from "./layFacets";
import { readFabric } from "./readFabric";
import { wrapVolume } from "./wrapVolume";

/** Share by which a stated shear may differ from the one that counts through rounding. */
const SAME: number = 1 / 1_048_576;

/**
 * Prepare the sheets and volumes of a request for the small steps.
 *
 * @param matters Everything that is made of points and moved, the cords first.
 * @param pieces Two points of each piece of a cord.
 * @param joined Two points that a hold makes one.
 * @returns `null` without any.
 */
export function prepareMeshes(
  report: IFindingReport,
  matters: readonly ILooseMatter[],
  pieces: readonly number[],
  joined: readonly (readonly [number, number])[],
): ILooseMeshes | null {
  const count: number = matters.reduce((sum, matter) => sum + matter.count, 0);
  const sheets: ILooseMeshes.ISheet[] = [];
  const volumes: ILooseMeshes.IVolume[] = [];
  const facets: number[] = [];
  const laid: Parameters<typeof layCharts>[0][number][] = [];
  const areas: Float64Array = new Float64Array(count);
  const kinds: Uint32Array = new Uint32Array(count);
  const components: Uint32Array = new Uint32Array(count);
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
    ) {
      components[first + point] = first + label;
      const group: number[] | undefined = pieces.get(label);
      if (group) group.push(first + point);
      else pieces.set(label, [first + point]);
    }
    for (const points of pieces.values())
      groups.push({ points, damping: declared.damping ?? 0 });
    if (isSheet(matter)) {
      checkFabrics(report, matter);
      if (isLaidFlat(matter.sheet)) laid.push({ first, facets: layFacets(matter.sheet, matter) });
      const fabrics: readonly ILooseFabric[] = Array.from(parents, (cell) =>
        readFabric(matter.sheet, cell),
      );
      sheets.push({ matter: number, sheet: matter, fabrics, wear });
      kinds.set(listKinds(matter, fabrics), first);
      wear += 3 * parents.length;
      for (let cell: number = 0; cell < parents.length; ++cell)
        if (matter.areas[cell] > 0)
          facets.push(first + cells[3 * cell], first + cells[3 * cell + 1], first + cells[3 * cell + 2]);
    } else if (isVolume(matter)) {
      volumes.push({ matter: number, volume: matter, wear });
      wear += 9 * parents.length;
      for (const corners of wrapVolume(matter))
        for (const corner of corners) facets.push(first + corner);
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
    kinds,
    components,
    charts: laid.length > 0 ? layCharts(laid, count) : null,
    groups,
    wear,
    joins: joinPoints(count, joined),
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

/** Find for each point of a sheet the material that has the most of the area around it. */
function listKinds(
  { count, areas, materials, mesh: { cells } }: ILooseSheet,
  fabrics: readonly ILooseFabric[],
): readonly number[] {
  const shares: Float64Array = new Float64Array(count * materials.length);
  for (const [cell, fabric] of fabrics.entries()) {
    const kind: number = materials.findIndex(({ id }) => id === fabric.material);
    for (const point of cells.subarray(3 * cell, 3 * cell + 3))
      shares[point * materials.length + kind] += areas[cell];
  }
  return Array.from({ length: count }, (_, point) => {
    const own: Float64Array = shares.subarray(
      point * materials.length,
      (point + 1) * materials.length,
    );
    return own.indexOf(own.reduce((most, share) => Math.max(most, share), 0));
  });
}

/** Tell where a sheet that is alike in all directions states a shear that no such matter has. */
function checkFabrics(
  report: IFindingReport,
  { part: { body, loose }, sheet }: ILooseSheet,
): void {
  const { id, triangles } = sheet;
  const total: number = triangles.length / 3;
  const panels: readonly IAutoMovieRigLooseSheet.IPanel[] = sheet.panels ?? [];
  // Of the sheet itself only what lies in no run counts.
  let bare: number = 0;
  while (panels.some((run) => bare >= run.from && bare < run.from + run.count)) ++bare;
  for (const cell of [bare, ...panels.map(({ from }) => from)]) {
    if (cell >= total) continue;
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
