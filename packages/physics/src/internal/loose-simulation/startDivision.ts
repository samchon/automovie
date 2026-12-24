import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";
import type { IMeshDivision } from "./IMeshDivision";
import { blendPoints } from "./blendPoints";
import { cornersOfSide } from "./cornersOfSide";
import { joinOrigins } from "./joinOrigins";

/** How many origins a point keeps. */
const ORIGINS: number = 3;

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
      for (
        let cell: number = 0, count: number = cells.length;
        cell < count;
        ++cell
      ) {
        const own: readonly number[] = cells[cell];
        if (!own.includes(a) || !own.includes(b)) continue;
        cells[cell] = exchange(own, b, point);
        cells.push(exchange(own, a, point));
        from.push(from[cell]);
      }
      for (
        let at: number = 0, count: number = sides.length;
        at < count;
        ++at
      ) {
        const own: readonly number[] = cornersOfSide(sides[at]);
        if (!own.includes(a) || !own.includes(b)) continue;
        const side: ILooseMesh.ISide = sides[at];
        sides[at] = withCorners(side, exchange(own, b, point));
        sides.push(withCorners(side, exchange(own, a, point)));
      }
      return point;
    },
    insert: (cell, weights) => {
      const [a, b, c]: readonly number[] = cells[cell];
      const point: number = born([a, b, c], weights);
      cells[cell] = [a, b, point];
      cells.push([b, c, point], [c, a, point]);
      from.push(from[cell], from[cell]);
      return point;
    },
    lay: (side) => {
      sides.push(side);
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

/** The same side between other points. */
function withCorners(
  { second, statement }: ILooseMesh.ISide,
  [a, b, c]: readonly number[],
): ILooseMesh.ISide {
  return { a, b, ...(c === undefined ? {} : { c }), second, statement };
}
