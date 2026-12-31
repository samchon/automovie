import type { IRoomCell } from "./IRoomCell";
import type { RoomPiece } from "./RoomPiece";
import { isRoomPieceNarrow } from "./isRoomPieceNarrow";
import { splitRoomPiece } from "./splitRoomPiece";

type Triple = readonly [number, number, number];

/**
 * List cells that cover all places to which a corner is nearer than the rest of the triangles at it.
 *
 * From such a place no edge comes nearer, so its direction makes no sharp angle with any of them.
 * These directions are a convex cone. It is cut out of the six sides of a cube and divided until no
 * direction in a cell leaves its axis by more than the angle.
 *
 * @param edges Directions of length one along the edges at the corner. With one left out the cells
 *   cover more than they have to.
 * @param cosine The cosine of the greatest angle between the axis of a cell and a direction in it.
 */
export function listCornerCells(
  corner: Triple,
  edges: readonly Triple[],
  cosine: number,
): readonly IRoomCell[] {
  const cells: IRoomCell[] = [];
  for (let axis: number = 0; axis < 3; ++axis)
    for (const way of [1, -1]) {
      let cone: RoomPiece | null = sideOfCube(axis, way);
      for (const edge of edges) {
        cone = splitRoomPiece(cone, edge, 0, SLIGHT).under;
        if (cone === null) break;
      }
      // Beside a cone this narrow the cells of a neighbour stand as good as in the same place.
      if (cone !== null && !isRoomPieceNarrow(cone, NARROWEST)) divide(cone);
    }
  return cells;

  function divide(cone: RoomPiece): void {
    const units: readonly Triple[] = Array.from(
      { length: cone.length / 3 },
      (_: unknown, i: number): Triple => unite(cone[3 * i]!, cone[3 * i + 1]!, cone[3 * i + 2]!),
    );
    const sum: readonly number[] = [0, 1, 2].map((at: number): number =>
      units.reduce((total: number, unit: Triple): number => total + unit[at]!, 0),
    );
    const axis: Triple = unite(sum[0]!, sum[1]!, sum[2]!);
    if (units.every((unit: Triple): boolean => dot(axis, unit) >= cosine)) {
      cells.push({
        axis,
        feet: units.flatMap((): Triple => corner),
        ways: units.flatMap((unit: Triple): readonly number[] =>
          unit.map((value: number): number => value / dot(axis, unit)),
        ),
        both: false,
      });
      return;
    }
    // Part it half way between the two corners that lie farthest from each other.
    let farthest: Triple = [0, 0, 0];
    for (const [i, one] of units.entries())
      for (const other of units.slice(i + 1)) {
        const way: Triple = [one[0] - other[0], one[1] - other[1], one[2] - other[2]];
        if (dot(way, way) > dot(farthest, farthest)) farthest = way;
      }
    const { over, under }: ReturnType<typeof splitRoomPiece> = splitRoomPiece(
      cone,
      unite(...farthest),
      0,
      0,
    );
    if (over !== null) divide(over);
    if (under !== null) divide(under);
  }
}

/** A side of the cube from -1 to 1, anticlockwise as seen from outside. */
function sideOfCube(axis: number, way: number): RoomPiece {
  const corners: readonly (readonly number[])[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
    ([u, v]: readonly number[]): readonly number[] => {
      const place: number[] = [way, way, way];
      place[(axis + 1) % 3] = u!;
      place[(axis + 2) % 3] = v!;
      return place;
    },
  );
  return (way === 1 ? corners : [...corners].reverse()).flat();
}

function unite(x: number, y: number, z: number): Triple {
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return [x / length, y / length, z / length];
}

function dot(a: Triple, b: Triple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** The rounding of a direction, with much room. */
const SLIGHT: number = 1 / 1_099_511_627_776;

/** The width below which a cone holds no direction that a neighbour lacks by more than this angle. */
const NARROWEST: number = 1 / 1_073_741_824;
