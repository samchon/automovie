import type { ILooseCase } from "./ILooseCase";
import type { ILooseGlue } from "./ILooseGlue";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseSwept } from "./ILooseSwept";
import type { IMeshChange } from "./IMeshChange";
import { blendPoints } from "./blendPoints";
import { soleOrigin } from "./soleOrigin";
import { weighCell } from "./weighCell";

/** Numbers that stay of the strain of each cell. A cord keeps its own in its lengths. */
const WEAR = { cord: 0, sheet: 3, volume: 9 } as const;

/**
 * Carry what the small steps keep over to other meshes.
 *
 * A part of a cell keeps the strain of the whole. What stuck to a cell goes on at that part of it in
 * which it lies at rest. The cells in which edges stand are found by who moves the edges, because that asks where
 * they are.
 */
export function traceSwept(
  given: ILooseCase,
  one: ILooseCase,
  swept: ILooseSwept,
  changes: readonly (IMeshChange | null)[],
  growth: ILooseGrowth,
): ILooseSwept {
  const solids: number = one.solids.length;
  const wear: number[] = [];
  let from: number = 0;
  for (
    const [matter, { declared: { type }, mesh: { parents } }] of
    given.matters.entries()
  ) {
    const width: number = WEAR[type];
    const cells: ArrayLike<number> = changes[matter]?.cells ??
      Array.from(parents, (
      _,
      cell,
    ) => cell);
    for (let cell: number = 0; cell < cells.length; ++cell)
      wear.push(...swept.wear.subarray(from + width * cells[cell], from + width * (cells[cell] + 1)));
    from += width * parents.length;
  }
  const heirs: Map<number, number[]> = new Map();
  for (let point: number = 0; point < one.masses.length; ++point) {
    const origin: number = soleOrigin(growth, point);
    if (origin >= 0) heirs.set(origin, [...(heirs.get(origin) ?? []), point]);
  }
  const freed: Set<number> = new Set();
  const byOrigin = new Map<number, number[]>();
  for (const key of swept.freed) {
    const origin = Math.floor(key / solids);
    const row = byOrigin.get(origin);
    if (row) row.push(key % solids);
    else byOrigin.set(origin, [key % solids]);
  }
  for (const row of byOrigin.values()) row.sort((a, b) => a - b);
  for (let point = 0; swept.freed.size > 0 && point < one.masses.length; ++point) {
    const own: readonly number[] = [3 * point, 3 * point + 1, 3 * point + 2].filter((
      at,
    ) => growth.weights[at] > 0).map(
      (at) => growth.points[at],
    );
    for (const solid of byOrigin.get(own[0]) ?? [])
      if (own.every((origin) => swept.freed.has(origin * solids + solid)))
        freed.add(point * solids + solid);
  }

  /** The cell and the weights in it at which something stuck to some points goes on. */
  function follow(
    points: readonly number[],
    weights: readonly number[],
  ): Pick<ILooseGlue, "points" | "weights"> {
    const matter: number = given.owners[points[0]];
    const change: IMeshChange | null = changes[matter];
    const [old, now]: readonly [ILooseMatter, ILooseMatter] = [
      given.matters[matter],
      one.matters[matter],
    ];
    if (!change)
      return { points: points.map((point) => point - old.first + now.first), weights };
    const width: number = now.mesh.cells.length / now.mesh.parents.length;
    const place: readonly number[] = [0, 1, 2].map((axis) =>
      points.reduce(
        (sum, point, k) => sum + weights[k] * old.rest[3 * (point - old.first) + axis],
        0,
      ),
    );
    let best: Pick<ILooseGlue, "points" | "weights"> | null = null;
    let deepest: number = -Infinity;
    for (const [cell, origin] of change.cells.entries()) {
      const before: Uint32Array = old.mesh.cells.subarray(
        width * origin,
        width * (origin + 1),
      );
      if (!points.every((point) => before.includes(point - old.first)))
        continue;
      const corners: readonly number[] = [
        ...now.mesh.cells.subarray(width * cell, width * (cell + 1)),
      ];
      const found: readonly number[] = weighCell(now.rest, corners, place);
      if (Math.min(...found) <= deepest) continue;
      deepest = Math.min(...found);
      best =
        { points: corners.map((corner) => now.first + corner), weights: found };
    }
    return best ??
      { points: points.map((point) => point - old.first + now.first), weights };
  }
  return {
    ...swept,
    wear: Float64Array.from(wear),
    radii: blendPoints(growth, swept.radii, 1),
    freed,
    glues: swept.glues.flatMap((glue) =>
      (heirs.get(glue.point) ?? []).map(
        (point): ILooseGlue => ({
          ...glue,
          point,
          ...(glue.points.length > 0 ? follow(glue.points, glue.weights) : {}),
        }),
      ),
    ),
    lips: [
      ...swept.lips.flatMap(([a, b]) => (heirs.get(a) ?? []).flatMap((first) => (heirs.get(b) ?? []).map((
        second,
      ) => [first, second] as const))),
      ...changes.flatMap((change, matter) => (change?.copies ?? []).map((
        [a, b],
      ) => [one.matters[matter].first + a, one.matters[matter].first + b] as const)),
    ],
  };
}
