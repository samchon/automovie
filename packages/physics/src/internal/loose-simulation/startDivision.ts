import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import type { IMeshDivision } from "./IMeshDivision";
import { blendPoints } from "./blendPoints";
import { cornersOfSide } from "./cornersOfSide";
import { joinOrigins } from "./joinOrigins";

/**
 * Begin to divide the cells of a mesh.
 *
 * Every cell at a line that gets a point is divided there in two, so all cells still meet corner to
 * corner. It is the same for the pieces of a cord, for triangles and for tetrahedra.
 *
 * A point keeps its three heaviest origins, whose weights are 1 together again. So one between more points than
 * that lies a little beside its place. Whoever wants it exact asks for the count first.
 *
 * @param rest Rest places of the points of the rig.
 * @reference Wu, Westermann and Dick, A survey of physically based simulation of cuts in deformable bodies,
 *   Computer Graphics Forum 34, 2015, section 2: refinement by new points on the lines that a cut crosses.
 */
export function startDivision(
  mesh: ILooseMesh,
  rest: Float64Array,
): IMeshDivision {
  const width: number = mesh.cells.length / mesh.parents.length;
  const places: number[] = [...blendPoints(mesh, rest)];
  const origins: (readonly (readonly [number, number])[])[] = Array.from(
    { length: mesh.count },
    (_, point) => [[point, 1]],
  );
  const cells: (readonly number[])[] = Array.from(mesh.parents, (_, cell) => [
    ...mesh.cells.subarray(width * cell, width * (cell + 1)),
  ]);
  const from: number[] = cells.map((_, cell) => cell);
  const sides: ILooseMesh.ISide[] = [...mesh.sides];
  // Incident indices keep splitLine and placeCuts O(degree) instead of O(cells + sides).
  const vertexCells: Set<number>[] = Array.from({ length: mesh.count }, () => new Set<number>());
  const parentCells: number[][] = Array.from({ length: cells.length }, (_, cell) => [cell]);
  for (let cell: number = 0; cell < cells.length; ++cell) {
    const own: readonly number[] = cells[cell]!;
    for (let k: number = 0; k < own.length; ++k) vertexCells[own[k]!]!.add(cell);
  }
  const vertexSides: Set<number>[] = Array.from({ length: mesh.count }, () => new Set<number>());
  for (let at: number = 0; at < sides.length; ++at) {
    const own: readonly number[] = cornersOfSide(sides[at]!);
    for (let k: number = 0; k < own.length; ++k) vertexSides[own[k]!]!.add(at);
  }
  function addCellIndex(cell: number, corners: readonly number[], parent: number): void {
    parentCells[parent]!.push(cell);
    for (let k: number = 0; k < corners.length; ++k) vertexCells[corners[k]!]!.add(cell);
  }
  function addSideIndex(at: number, corners: readonly number[]): void {
    for (let k: number = 0; k < corners.length; ++k) vertexSides[corners[k]!]!.add(at);
  }

  function born(
    corners: readonly number[],
    weights: readonly number[],
  ): number {
    const sums: Map<number, number> = new Map();
    for (const [k, corner] of corners.entries()) {
      for (const [point, weight] of origins[corner])
        sums.set(point, (sums.get(point) ?? 0) + weights[k] * weight);
    }
    const kept: readonly (readonly [number, number])[] = [...sums]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, ORIGINS);
    const whole: number = kept.reduce((sum, [, weight]) => sum + weight, 0);
    const own: readonly (readonly [number, number])[] =
      sums.size > ORIGINS
        ? kept.map(([point, weight]) => [point, weight / whole])
        : kept;
    for (let axis: number = 0; axis < 3; ++axis)
      places.push(
        own.reduce(
          (sum, [point, weight]) => sum + weight * places[3 * point + axis],
          0,
        ),
      );
    vertexCells.push(new Set<number>());
    vertexSides.push(new Set<number>());
    return origins.push(own) - 1;
  }
  function exchange(
    corners: readonly number[],
    old: number,
    point: number,
  ): readonly number[] {
    return corners.map((corner) => (corner === old ? point : corner));
  }

  return {
    width,
    places,
    cells,
    from,
    sides,
    countOrigins: (a, b) => {
      const own: ReadonlySet<number> = new Set(
        [...origins[a], ...origins[b]].map(([point]) => point),
      );
      const declared: ReadonlySet<number> = new Set(
        [...own].flatMap((point) =>
          [0, 1, 2].flatMap((k) =>
            mesh.weights[ORIGINS * point + k] === 0
              ? []
              : [mesh.points[ORIGINS * point + k]],
          ),
        ),
      );
      return Math.max(own.size, declared.size);
    },
    splitLine: (a, b, share) => {
      const point: number = born([a, b], [1 - share, share]);
      const cellsA: Set<number> = vertexCells[a]!;
      const cellsB: Set<number> = vertexCells[b]!;
      const [smallC, bigC]: [Set<number>, Set<number>] =
        cellsA.size <= cellsB.size ? [cellsA, cellsB] : [cellsB, cellsA];
      const hitCells: number[] = [];
      for (const cell of smallC) if (bigC.has(cell)) hitCells.push(cell);
      hitCells.sort((x, y) => x - y);
      for (let i: number = 0; i < hitCells.length; ++i) {
        const cell: number = hitCells[i]!;
        const own: readonly number[] = cells[cell]!;
        const first: readonly number[] = exchange(own, b, point);
        const second: readonly number[] = exchange(own, a, point);
        cells[cell] = first;
        cellsB.delete(cell);
        vertexCells[point]!.add(cell);
        const added: number = cells.push(second) - 1;
        const parent: number = from[cell]!;
        from.push(parent);
        addCellIndex(added, second, parent);
      }
      const sidesA: Set<number> = vertexSides[a]!;
      const sidesB: Set<number> = vertexSides[b]!;
      const [smallS, bigS]: [Set<number>, Set<number>] =
        sidesA.size <= sidesB.size ? [sidesA, sidesB] : [sidesB, sidesA];
      const hitSides: number[] = [];
      for (const at of smallS) if (bigS.has(at)) hitSides.push(at);
      hitSides.sort((x, y) => x - y);
      for (let i: number = 0; i < hitSides.length; ++i) {
        const at: number = hitSides[i]!;
        const side: ILooseMesh.ISide = sides[at]!;
        const own: readonly number[] = cornersOfSide(side);
        const first: readonly number[] = exchange(own, b, point);
        const second: readonly number[] = exchange(own, a, point);
        sides[at] = withCorners(side, first);
        sidesB.delete(at);
        vertexSides[point]!.add(at);
        const added: number = sides.push(withCorners(side, second)) - 1;
        addSideIndex(added, second);
      }
      return point;
    },
    insert: (cell, weights) => {
      const [a, b, c]: readonly number[] = cells[cell];
      const point: number = born([a, b, c], weights);
      const parent: number = from[cell]!;
      cells[cell] = [a, b, point];
      vertexCells[c]!.delete(cell);
      vertexCells[point]!.add(cell);
      const c1: readonly number[] = [b, c, point];
      const c2: readonly number[] = [c, a, point];
      const added1: number = cells.push(c1) - 1;
      const added2: number = cells.push(c2) - 1;
      from.push(parent, parent);
      addCellIndex(added1, c1, parent);
      addCellIndex(added2, c2, parent);
      return point;
    },
    lay: (side) => {
      const added: number = sides.push(side) - 1;
      addSideIndex(added, cornersOfSide(side));
    },
    cellsOfParent: (parent) => parentCells[parent] ?? [],
    hasCellWith: (corners) => {
      if (corners.length === 0) return cells.length > 0;
      let smallest: Set<number> = vertexCells[corners[0]!]!;
      for (let i: number = 1; i < corners.length; ++i) {
        const cand: Set<number> = vertexCells[corners[i]!]!;
        if (cand.size < smallest.size) smallest = cand;
      }
      for (const cell of smallest) {
        let all: boolean = true;
        for (let i: number = 0; i < corners.length; ++i) {
          if (!vertexCells[corners[i]!]!.has(cell)) {
            all = false;
            break;
          }
        }
        if (all) return true;
      }
      return false;
    },
    finish: (): IMeshChange => {
      const points: Uint32Array = new Uint32Array(ORIGINS * origins.length);
      const weights: Float64Array = new Float64Array(ORIGINS * origins.length);
      for (const [point, own] of origins.entries())
        for (let k: number = 0; k < ORIGINS; ++k) {
          points[ORIGINS * point + k] = (own[k] ?? own[0])[0];
          weights[ORIGINS * point + k] = own[k]?.[1] ?? 0;
        }
      return {
        points,
        weights,
        copies: [],
        cells: Uint32Array.from(from),
        mesh: {
          count: origins.length,
          cells: Uint32Array.from(cells.flat()),
          parents: Uint32Array.from(from, (cell) => mesh.parents[cell]),
          ...joinOrigins(mesh, { points, weights }),
          sides: [...sides],
          laid: mesh.laid,
          parted: mesh.parted,
        },
      };
    },
  };
}

/** How many origins a point keeps. */
const ORIGINS: number = 3;

/** The same side between other points. */
function withCorners(
  { second, statement }: ILooseMesh.ISide,
  [a, b, c]: readonly number[],
): ILooseMesh.ISide {
  return { a, b, ...(c === undefined ? {} : { c }), second, statement };
}
