import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseFabric } from "./ILooseFabric";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSheet } from "./ILooseSheet";
import type { ILooseVolume } from "./ILooseVolume";
import { checkFabrics } from "./checkFabrics";
import { isLaidFlat } from "./isLaidFlat";
import { isLooseSheet } from "./isLooseSheet";
import { joinPoints } from "./joinPoints";
import { labelPieces } from "./labelPieces";
import { layCharts } from "./layCharts";
import { layFacets } from "./layFacets";
import { measureDoubleArea } from "./measureDoubleArea";
import { wrapVolume } from "./wrapVolume";

/**
 * Prepare the sheets and volumes of a request for the small steps.
 *
 * @param matters Everything that is made of points and moved, the cords first.
 * @param rest Rest positions of all points in the request, in metres.
 * @param pieces Two points of each piece of a cord.
 * @param joined Two points that a hold makes one.
 * @returns `null` without any.
 */
export function prepareMeshes(
  report: IFindingReport,
  matters: readonly ILooseMatter[],
  rest: Float64Array,
  pieces: readonly number[],
  joined: readonly (readonly [number, number])[],
): ILooseMeshes | null {
  const count: number = matters.reduce((sum, matter) => sum + matter.count, 0);
  const sheets: ILooseMeshes.ISheet[] = [];
  const volumes: ILooseMeshes.IVolume[] = [];
  const facets: number[] = [];
  const offsets = new Uint32Array(matters.length + 1);
  const laid: Parameters<typeof layCharts>[0][number][] = [];
  const areas: Float64Array = new Float64Array(count);
  const kinds: Uint32Array = new Uint32Array(count);
  const components: Uint32Array = new Uint32Array(count);
  const groups: { readonly points: readonly number[]; readonly damping: number }[] = [];
  let wear: number = 0;
  for (const [number, matter] of matters.entries()) {
    offsets[number] = facets.length;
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
    if (isLooseSheet(matter)) {
      const { fabrics, part, sheet } = matter;
      checkFabrics(report, sheet, part.body, part.loose!);
      if (isLaidFlat(matter.sheet))
        laid.push({ first, facets: layFacets(matter.sheet, matter) });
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
  offsets[matters.length] = facets.length;

  const edges: Map<number, readonly [number, number]> = new Map();
  for (let at: number = 0; at < facets.length; at += 3) {
    const corners: readonly number[] = facets.slice(at, at + 3);
    const twice: number = measureDoubleArea(
      rest,
      corners[0],
      corners[1],
      corners[2],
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
    offsets,
    facets: Uint32Array.from(facets),
    edges: Uint32Array.from([...[...edges.values()].flat(), ...pieces]),
    points: Uint32Array.from([...new Set([...facets, ...pieces])]).sort(),
  };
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
  const numbers = new Map<string, Map<number | undefined, number>>();
  for (const [k, { id, friction }] of materials.entries()) {
    let kinds = numbers.get(id);
    if (!kinds) numbers.set(id, kinds = new Map());
    if (!kinds.has(friction)) kinds.set(friction, k);
  }
  for (const [cell, fabric] of fabrics.entries()) {
    const kind: number = numbers.get(fabric.material)!.get(fabric.friction)!;
    for (let at: number = 3 * cell; at < 3 * cell + 3; ++at)
      shares[cells[at] * materials.length + kind] += areas[cell];
  }
  return Array.from({ length: count }, (_, point) => {
    const base: number = point * materials.length;
    let most: number = 0;
    for (let kind: number = 1; kind < materials.length; ++kind)
      if (shares[base + kind] > shares[base + most]) most = kind;
    return most;
  });
}
