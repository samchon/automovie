import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightSurface } from "./IFlightSurface";
import { SPARE } from "./SPARE";
import { placeMove } from "./placeMove";

/** Give a point of the world in the frame in which a surface states its triangles. */
export function placeOnSurface(
  { isGround }: Pick<IFlightSurface, "isGround">,
  solid: AutoMoviePhysicsInfluencePreparing.IMove,
  second: number,
  point: IAutoMovieVector3,
  side: "left" | "right" = "right",
): {
  readonly point: IAutoMovieVector3;

  /** Metres by which rounding may have moved it, with that of the point itself. */
  readonly blur: number;
} {
  const size: number = AutoMovieGeometryVector3.length(point);
  if (isGround) return { point, blur: 4 * SPARE * size };
  const placed: Float64Array = new Float64Array(7);
  placeMove(solid, second, placed, 0, side);
  const [x, y, z, a, b, c, d]: Float64Array = placed;
  const origin: IAutoMovieVector3 = { x: x!, y: y!, z: z! };
  return {
    point: AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse({ x: a!, y: b!, z: c!, w: d! }),
      AutoMovieGeometryVector3.subtract(point, origin),
    ),
    blur: 4 * SPARE * (size + AutoMovieGeometryVector3.length(origin)),
  };
}
