import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import { FamilyConicBoundaryGeometry } from "./FamilyConicBoundaryGeometry";
import type { NodeCanvasTypes as N } from "./render/NodeCanvasTypes";

/** Find the actual used vertices that carry the operator's published cycles. */
export function FamilyConicRealizedSeams(
  real: IAutoMovieConstructionRealization.IRealization,
  include: ReadonlySet<string>,
) {
  const { body, mesh } = real;
  const cycles = body.faces.flatMap(({ chain, cycles }) =>
    include.has(chain)
      ? cycles.map((cycle, index) => ({ chain, cycle, index }))
      : [],
  );
  const ids: Set<number> = new Set(cycles.flatMap(({ cycle }) => cycle.points));
  const byAddress: Map<string, number[]> = new Map();
  const owners: Set<number> = new Set();

  /** Address a published vertex in exactly the kernel's owning chart. */
  function key(owner: number, a: number, b: number): string {
    return `${owner},${a},${b}`;
  }

  for (const id of ids) {
    const { chain, chart } = body.points[id]!;
    const owner: number = mesh.owners.indexOf(chain);
    owners.add(owner);
    const address: string = key(owner, ...chart);
    const at: number[] = byAddress.get(address) ?? [];
    at.push(id);
    byAddress.set(address, at);
  }
  const used: Uint8Array = new Uint8Array(mesh.positions.length / 3);
  for (const vertex of mesh.indices) used[vertex] = 1;
  const resolved: Map<number, number> = new Map();
  const ambiguous: Set<number> = new Set();
  for (let v: number = 0; v < used.length; ++v) {
    const owner: number = mesh.coordinates[3 * v]!;
    if (used[v] === 0 || !owners.has(owner)) continue;
    const selected: number[] | undefined = byAddress.get(
      key(owner, mesh.coordinates[3 * v + 1]!, mesh.coordinates[3 * v + 2]!),
    );
    if (selected === undefined) continue;
    for (const id of selected)
      if (resolved.has(id)) ambiguous.add(id);
      else resolved.set(id, v);
  }

  /** Draw the same indexed cycle after evaluating either set of coordinates. */
  function curves(positions: readonly number[]): N.Curve[] {
    return cycles.flatMap(({ chain, cycle, index }): N.Curve[] => {
      if (cycle.points.some((id) => !resolved.has(id) || ambiguous.has(id)))
        return [];
      return [
        {
          id: `${chain}.${index}`,
          points: cycle.points.map((id): N.Point => {
            const at: number = 3 * resolved.get(id)!;
            return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
          }),
          closed: true,
          colour: "007f87",
        },
      ];
    });
  }

  return {
    curves,
    evidence: {
      boundaryJets: FamilyConicBoundaryGeometry(real, include),
      cycles: cycles.map(({ chain, cycle, index }) => ({
        chain,
        index,
        points: cycle.points.length,
        missing: cycle.points.filter((id) => !resolved.has(id)).length,
        ambiguous: cycle.points.filter((id) => ambiguous.has(id)).length,
      })),
    },
  };
}
