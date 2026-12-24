import type { ILooseSurface } from "./ILooseSurface";
import { pointNormals } from "./pointNormals";

/**
 * Draw a sheet as a closed shell of its thickness: a front, a back and a rim along
 * every edge that belongs to one triangle alone. A cut makes such edges, so its sides
 * get a rim too.
 *
 * @param count Number of points.
 */
export function looseSheet(
  cells: ArrayLike<number>,
  thickness: number,
  count: number,
): ILooseSurface {
  const front: readonly number[] = Array.from(cells);
  const edges: Map<string, readonly [from: number, to: number] | null> = new Map();
  for (let first: number = 0; first < front.length; first += 3)
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
      const [from, to]: readonly [number, number] = [
        front[first + a]!,
        front[first + b]!,
      ];
      const key: string = `${Math.min(from, to)} ${Math.max(from, to)}`;
      edges.set(key, edges.has(key) ? null : [from, to]);
    }
  const rim: readonly (readonly [from: number, to: number])[] = [...edges.values()].flatMap(
    (edge) => edge ? [edge] : [],
  );
  const all: readonly number[] = Array.from(
    { length: count },
    (_, point): number => point,
  );
  const back: number[] = [];
  for (let first: number = 0; first < front.length; first += 3)
    back.push(count + front[first]!, count + front[first + 2]!, count + front[first + 1]!);
  const start: number = 2 * count;
  return {
    points: Uint32Array.from([...all, ...all, ...rim.flatMap((
      [from, to],
    ): readonly number[] => [from, to, to, from])]),
    sides: Uint8Array.from([...all.map((): number => 0), ...all.map((): number => 1), ...rim.flatMap((): readonly number[] => [0, 0, 1, 1])]),
    triangles: [
      ...front, ...back,
      ...rim.flatMap((_, i): readonly number[] => {
        const at: number = start + 4 * i;
        return [at + 3, at + 2, at + 1, at + 3, at + 1, at];
      }),
    ],
    place: (points, positions, normals): void => {
      const across: Float32Array = pointNormals(points, front);
      const half: number = thickness / 2;
      function put(vertex: number, point: number, side: number): void {
        for (const axis of [0, 1, 2])
          positions[3 * vertex + axis] = points[3 * point + axis]! + side * half * across[3 * point + axis]!;
      }
      for (const point of all) {
        put(point, point, 1);
        put(count + point, point, -1);
        for (const axis of [0, 1, 2]) {
          normals[3 * point + axis] = across[3 * point + axis]!;
          normals[3 * (count + point) + axis] = -across[3 * point + axis]!;
        }
      }
      for (const [i, [from, to]] of rim.entries()) {
        const along: readonly number[] = [0, 1, 2].map((axis): number => points[3 * to + axis]! - points[3 * from + axis]!);
        for (
          const [corner, [point, side]] of
          ([[from, 1], [to, 1], [to, -1], [from, -1]] as const).entries()
        ) {
          const vertex: number = start + 4 * i + corner;
          put(vertex, point, side);
          const [nx, ny, nz]: readonly number[] = [0, 1, 2].map((
            axis,
          ): number => across[3 * point + axis]!);
          const out: readonly number[] = [along[1]! * nz! - along[2]! * ny!, along[2]! * nx! - along[0]! * nz!, along[0]! * ny! - along[1]! * nx!];
          const length: number = Math.hypot(...out) || 1;
          for (const axis of [0, 1, 2])
            normals[3 * vertex + axis] = out[axis]! / length;
        }
      }
    },
  };
}
