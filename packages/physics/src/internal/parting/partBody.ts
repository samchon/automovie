import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsBodyParting } from "../../services/AutoMoviePhysicsBodyParting";
import { comparePieces } from "./comparePieces";

/**
 * Give the pieces of a body its movement, and compare them with it.
 *
 * Each piece receives `v + ω × (origin − centre)` and angular velocity `ω`,
 * preserving total linear and angular momentum when piece masses, centres, and
 * shifted inertias match the whole by the parallel-axis theorem.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: rigid-body velocity field, momentum
 *   conservation, and the parallel-axis theorem.
 */
export function partBody(
  props: AutoMoviePhysicsBodyParting.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsBodyParting.IParted, AutoMoviePhysicsBodyParting.IParted> {
  const { whole }: AutoMoviePhysicsBodyParting.IProps = props;
  const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(whole.angular, AutoMovieGeometryMath.radians(1));
  const pieces: AutoMoviePhysicsBodyParting.IMoved[] = [];
  let momentum: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(whole.linear, whole.mass);
  let moment: IAutoMovieVector3 = turnBy(whole.inertia, spin);
  const compared: IAutoMovieStagingResult<number, number> = comparePieces(
    props,
    "AutoMoviePhysicsBodyParting.part",
    (piece: AutoMoviePhysicsBodyParting.IPiece, arm: IAutoMovieVector3): void => {
      const speed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(whole.linear, AutoMovieGeometryVector3.cross(spin, arm));
      const item: AutoMoviePhysicsBodyParting.IMoved = {
        linear: piece.origin === piece.centre
          ? speed
          : AutoMovieGeometryVector3.add(whole.linear, AutoMovieGeometryVector3.cross(spin, AutoMovieGeometryVector3.subtract(piece.origin, whole.centre))),
        angular: whole.angular,
        momentum: AutoMovieGeometryVector3.scale(speed, piece.mass),
        moment: turnBy(piece.inertia, spin),
      };
      pieces.push(item);
      momentum = AutoMovieGeometryVector3.subtract(momentum, item.momentum);
      moment = AutoMovieGeometryVector3.subtract(moment, AutoMovieGeometryVector3.add(item.moment, AutoMovieGeometryVector3.cross(arm, item.momentum)));
    },
  );
  return { ...compared, value: { pieces, mass: compared.value, momentum, moment } };
}

/** Multiply an inertia by a turning speed in radians per second. */
function turnBy(
  [xx, yy, zz, yz, zx, xy]: Float64Array,
  { x, y, z }: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.create(
    xx * x + xy * y + zx * z,
    xy * x + yy * y + yz * z,
    zx * x + yz * y + zz * z,
  );
}
