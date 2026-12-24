import { readFold } from "./readFold";

/**
 * Read a fold and how it follows its points: both ends of the side, then the corner across from it on either side.
 *
 * @reference Bridson, Marino and Fedkiw, Simulation of clothing with folds and wrinkles, SCA 2003, section 4: each
 *   corner turns its triangle about the side, and both ends take the opposite by where the corners lie along it.
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): the change of a fold by its four points
 */
export function foldMoves(
  places: Float64Array,
  points: readonly number[],
): IFolded {
  const [a, b, c, d]: readonly (readonly number[])[] = points.map((point) => [
    places[3 * point],
    places[3 * point + 1],
    places[3 * point + 2],
  ]);
  const moves: Float64Array = new Float64Array(12);
  const angle: number = readFold(a, b, c, d);
  const [ex, ey, ez]: readonly number[] = [
    b[0] - a[0],
    b[1] - a[1],
    b[2] - a[2],
  ];
  const long: number = ex * ex + ey * ey + ez * ez;
  const [cx, cy, cz]: readonly number[] = [
    c[0] - a[0],
    c[1] - a[1],
    c[2] - a[2],
  ];
  const [dx, dy, dz]: readonly number[] = [
    d[0] - a[0],
    d[1] - a[1],
    d[2] - a[2],
  ];
  const out: readonly (readonly number[])[] = [
    [ey * cz - ez * cy, ez * cx - ex * cz, ex * cy - ey * cx],
    [dy * ez - dz * ey, dz * ex - dx * ez, dx * ey - dy * ex],
  ];
  const sizes: readonly number[] = out.map(
    ([x, y, z]) => x * x + y * y + z * z,
  );
  if (!(long > 0 &&
    sizes[0] > 0 &&
    sizes[1] > 0))
    return { angle: Number.isFinite(angle) ? angle : 0, moves };
  const shares: readonly number[] = [
    (cx * ex + cy * ey + cz * ez) / long,
    (dx * ex + dy * ey + dz * ez) / long,
  ];
  for (let axis: number = 0; axis < 3; ++axis)
    for (let side: number = 0; side < 2; ++side) {
      const own: number = (-out[side][axis] * Math.sqrt(long)) / sizes[side];
      moves[6 + 3 * side + axis] = own;
      moves[axis] -= (1 - shares[side]) * own;
      moves[3 + axis] -= shares[side] * own;
    }
  return { angle, moves };
}

/** The angle of a fold, and how its four points change it. */
interface IFolded {
  /** Radians, as `readFold` tells them. */
  readonly angle: number;

  /** Radians for each metre of each point, twelve numbers. All 0 where a triangle beside it has no area. */
  readonly moves: Float64Array;
}
