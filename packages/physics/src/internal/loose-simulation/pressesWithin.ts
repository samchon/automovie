import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Prove without a search that contacts give a force along a line.
 *
 * Where the line meets the hull of the contacts, some shares of them have their mean on the line. If
 * each contact gives its share of the whole force, all of them together give the force and no moment
 * about that place. So it is enough that every friction cone holds the direction of the force. Seen
 * along the force the line is one point, and it meets the hull where this point lies in the outline.
 *
 * @param near How far the line may lie beside where it is asked, metres. A twist about it that is no
 *   greater than the moment of that way counts as none.
 * @returns `false` where this proves nothing. The contacts may still give the force by shares that
 *   point otherwise, and at one point or along one edge there is no outline.
 */
export function pressesWithin(
  contacts: readonly IContact[],
  { force, point, twist }: ILine,
  near: number,
): boolean {
  const square: number = AutoMovieGeometryVector3.dot(force, force);
  if (square === 0 || twist * twist > near * near * square) return false;
  for (const { normal, friction } of contacts) {
    const presses: number = AutoMovieGeometryVector3.dot(force, normal);
    if (presses <= 0 || square > (1 +
      friction * friction) * presses * presses)
      return false;
  }
  const turn: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(force, UP);
  const { x, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, point);
  const outline: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
    contacts.map((contact) => AutoMovieGeometryQuaternion.rotateVector(turn, contact.point)),
  );
  if (outline.length < 3) return false;
  let [least, most]: [number, number] = [Infinity, -Infinity];
  for (const [index, corner] of outline.entries()) {
    const next: IAutoMovieVector3 = outline[(index + 1) % outline.length];
    const side: number = (next.x -
      corner.x) * (z -
      corner.z) -
      (next.z -
      corner.z) * (x -
      corner.x);
    least = Math.min(least, side);
    most = Math.max(most, side);
  }
  return least > 0 || most < 0;
}

/** A place that presses within a round friction cone. */
interface IContact {
  readonly point: IAutoMovieVector3;

  /** Unit direction in which it presses. */
  readonly normal: IAutoMovieVector3;
  readonly friction: number;
}

/** A force, newtons, along a line through a place, with a twist about that line in newton metres. */
interface ILine {
  readonly force: IAutoMovieVector3;
  readonly point: IAutoMovieVector3;
  readonly twist: number;
}
