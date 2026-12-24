import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The mean of some attitudes. */
interface ISharedTurn {
  /** The mean, a unit quaternion. */
  readonly rotation: readonly [number, number, number, number];

  /** How the mean turns with each of them: nine numbers row by row, which sum to the unit matrix. */
  readonly shares: readonly (readonly number[])[];

  /** Whether one rotation was nearest to all. Else that with the greatest weight counts. */
  readonly single: boolean;
}

/** The unit matrix. */
const WHOLE: readonly number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** A matrix that hands nothing on. */
const NONE: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];

/**
 * Find the rotation nearest to some attitudes under their weights, and how it follows each of them.
 *
 * With `B` as the turn from the mean to one of them, the nearest rotation keeps `sum(w B)` symmetric. So its
 * turning speed is `K(sum(w B))^-1 sum(w K(B) spin)` with `K(B) = trace(B) 1 - B`.
 *
 * @param turns Unit quaternions.
 */
export function shareTurns(
  turns: readonly (readonly [number, number, number, number])[],
  weights: readonly number[],
): ISharedTurn {
  if (turns.length === 1)
    return { rotation: turns[0], shares: [WHOLE], single: true };
  const mean: IAutoMovieQuaternion | null = Quaternion.averageRotationsChordal(
    turns.map(([x, y, z, w]) => ({ x, y, z, w })),
    weights,
  );
  if (!mean) {
    const chosen: number = weights.indexOf(Math.max(...weights));
    return {
      rotation: turns[chosen],
      shares: turns.map((_, member) => (member === chosen ? WHOLE : NONE)),
      single: false,
    };
  }
  const changes: readonly (readonly number[])[] = turns.map(
    ([x, y, z, w], member) => {
      const turn: IAutoMovieQuaternion = Quaternion.multiply(
        { x, y, z, w },
        { x: -mean.x, y: -mean.y, z: -mean.z, w: mean.w },
      );
      const [a, b, c] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map(
        (axis) => Quaternion.rotateVector(turn, axis),
      );
      return [b.y + c.z, -b.x, -c.x, -a.y, a.x + c.z, -c.y, -a.z, -b.z, a.x + b.y].map(
        (entry) => entry * weights[member],
      );
    },
  );
  const [xx, xy, xz, yx, yy, yz, zx, zy, zz]: readonly number[] = WHOLE.map(
    (_, entry) => changes.reduce((sum, change) => sum + change[entry], 0),
  );
  // It is symmetric and positive wherever a single rotation is nearest.
  const minors: readonly number[] = [
    yy * zz - yz * zy,
    xz * zy - xy * zz,
    xy * yz - xz * yy,
    yz * zx - yx * zz,
    xx * zz - xz * zx,
    xz * yx - xx * yz,
    yx * zy - yy * zx,
    xy * zx - xx * zy,
    xx * yy - xy * yx,
  ];
  const size: number = xx * minors[0] + xy * minors[3] + xz * minors[6];
  return {
    rotation: [mean.x, mean.y, mean.z, mean.w], single: true,
    shares: changes.map((change) => WHOLE.map((_, entry) => {
      const [row, column]: [number, number] = [3 * Math.floor(entry / 3), entry % 3];
      return (minors[row] * change[column] + minors[row + 1] * change[3 + column] + minors[row + 2] * change[6 + column]) / size;
    })),
  };
}
