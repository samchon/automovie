import type { ILooseSurface } from "./ILooseSurface";
import type { ISheetAttribute } from "./ISheetAttribute";
import type { ISheetPattern } from "./ISheetPattern";
import { pointNormals } from "./pointNormals";

/**
 * Draw a sheet with a front, a back and a rim along each open edge.
 *
 * Corners with distinct paint get separate rows. Normals, thickness and open
 * edges belong to the physical points, so a texture seam never opens a gap.
 *
 * @param count Number of physical points.
 */
export function looseSheet(
  cells: ArrayLike<number>,
  thickness: number,
  count: number,
  pattern?: ISheetPattern,
): ILooseSurface {
  const physical: readonly number[] = Array.from(cells);
  const half: number = thickness / 2;
  const radii: Float64Array | undefined = pattern?.thickness
    ? new Float64Array(count)
    : undefined;
  if (radii)
    for (const [corner, point] of physical.entries())
      radii[point] =
        Math.max(radii[point]!, pattern!.thickness![Math.floor(corner / 3)]! / 2);

  const points: number[] = Array.from(
    { length: count },
    (_: unknown, point: number): number => point,
  );
  const source: number[] = [];
  const channels: readonly ISheetAttribute[] = pattern?.attributes ?? [];
  const front: readonly number[] = channels.length ? splitCorners() : physical;
  function splitCorners(): readonly number[] {
    const rows: Map<string, number> = new Map();
    return physical.map((point: number, corner: number): number => {
      let key: string = String(point);
      for (const { size, values } of channels)
        for (let part: number = 0; part < size; ++part)
          key += " " + values[size * corner + part];
      const previous: number | undefined = rows.get(key);
      if (previous !== undefined) return previous;
      const row: number = source[point] === undefined ? point : points.push(point) - 1;
      source[row] = corner;
      rows.set(key, row);
      return row;
    });
  }

  const edges: Map<string, readonly [from: number, to: number] | null> = new Map();
  const rows: number = points.length;
  const back: number[] = [];
  for (let first: number = 0; first < physical.length; first += 3) {
    back.push(
      rows + front[first]!,
      rows + front[first + 2]!,
      rows + front[first + 1]!,
    );
    for (const [a, b] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ] as const) {
      const from: number = physical[first + a]!;
      const to: number = physical[first + b]!;
      const key: string = `${Math.min(from, to)} ${Math.max(from, to)}`;
      edges.set(
        key,
        edges.has(key) ? null : [front[first + a]!, front[first + b]!],
      );
    }
  }
  const rim: readonly (readonly [from: number, to: number])[] = [...edges.values()].flatMap(
    (
      edge: readonly [number, number] | null,
    ): readonly (readonly [number, number])[] =>
      edge ? [edge] : [],
  );
  const start: number = 2 * rows;
  const carriers: Uint32Array = new Uint32Array(start + 4 * rim.length);
  const sides: Uint8Array = new Uint8Array(carriers.length);
  carriers.set(points);
  carriers.set(points, rows);
  sides.fill(1, rows, start);
  const triangles: number[] = [...front, ...back];
  for (const [i, [from, to]] of rim.entries()) {
    const at: number = start + 4 * i;
    carriers.set([points[from]!, points[to]!, points[to]!, points[from]!], at);
    sides.fill(1, at + 2, at + 4);
    triangles.push(at + 3, at + 2, at + 1, at + 3, at + 1, at);
  }
  return {
    points: carriers,
    sides,
    triangles,
    attributes: channels.map((
      { name, size, values }: ISheetAttribute,
    ): ISheetAttribute => {
      const expanded: Float32Array = new Float32Array(size * carriers.length);
      for (const [row, corner] of source.entries()) {
        if (corner === undefined) continue;
        expanded.set(values.subarray(size * corner, size * (corner + 1)), size * row);
      }
      expanded.copyWithin(size * rows, 0, size * rows);
      for (const [i, [from, to]] of rim.entries()) {
        const at: number = start + 4 * i;
        expanded.copyWithin(size * at, size * from, size * (from + 1));
        expanded.copyWithin(size * (at + 1), size * to, size * (to + 1));
        expanded.copyWithin(size * (at + 2), size * to, size * (to + 1));
        expanded.copyWithin(size * (at + 3), size * from, size * (from + 1));
      }
      return { name, size, values: expanded };
    }),
    across: (positions: Float32Array): Float32Array => pointNormals(positions, physical),
    place: (
      positions: Float32Array,
      vertices: Float32Array,
      normals: Float32Array,
      across: Float32Array = pointNormals(positions, physical),
    ): void => {
      for (let row: number = 0; row < rows; ++row) {
        const point: number = points[row]!;
        const radius: number = radii?.[point] ?? half;
        for (let axis: number = 0; axis < 3; ++axis) {
          const at: number = 3 * point + axis;
          const out: number = 3 * row + axis;
          const offset: number = radius * across[at]!;
          vertices[out] = positions[at]! + offset;
          vertices[3 * rows + out] = positions[at]! - offset;
          normals[out] = across[at]!;
          normals[3 * rows + out] = -across[at]!;
        }
      }
      for (const [i, [from, to]] of rim.entries()) {
        const a: number = 3 * points[from]!;
        const b: number = 3 * points[to]!;
        const dx: number = positions[b]! - positions[a]!;
        const dy: number = positions[b + 1]! - positions[a + 1]!;
        const dz: number = positions[b + 2]! - positions[a + 2]!;
        for (let end: number = 0; end < 2; ++end) {
          const at: number = end === 0 ? a : b;
          const row: number = 3 * (end === 0 ? from : to);
          const out: number = 3 * (start + 4 * i + end);
          const inside: number = 3 * (start + 4 * i + 3 - end);
          vertices.copyWithin(out, row, row + 3);
          vertices.copyWithin(inside, 3 * rows + row, 3 * rows + row + 3);
          const x: number = dy * across[at + 2]! - dz * across[at + 1]!;
          const y: number = dz * across[at]! - dx * across[at + 2]!;
          const z: number = dx * across[at + 1]! - dy * across[at]!;
          const length: number = Math.sqrt(x * x + y * y + z * z) || 1;
          normals[out] = x / length;
          normals[out + 1] = y / length;
          normals[out + 2] = z / length;
          normals.copyWithin(inside, out, out + 3);
        }
      }
    },
  };
}
