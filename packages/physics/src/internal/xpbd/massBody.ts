import {
  AutoMovieGeometryMath,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";

export function massBody(
  source: Pick<IBody, "center" | "orientation" | "mass" | "friction" | "restitution" | "shape" | "halfExtents">,
  index: number,
  inertia: Vector,
): IBody {
  const { mass, orientation, friction } = source;
  const issues = new AutoMovieGeometryViolationCollector();
  issues.unitQuaternion("orientation", orientation, "principal frame");
  if (issues.items.length || friction < 0)
    throw new RangeError("Invalid centre, friction or principal frame.");
  if (source.restitution !== 0)
    throw new RangeError("This XPBD contact pass requires zero restitution.");
  // Box inertia computation can overflow binary64 for large extents, and
  // subnormal masses or moments overflow their reciprocals.
  if (mass !== null && (
    mass <= 0 || AutoMovieGeometryMath.overflowsBinary64(1 / mass) ||
    inertia.x <= 0 || AutoMovieGeometryMath.overflowsBinary64(inertia.x) || AutoMovieGeometryMath.overflowsBinary64(1 / inertia.x) ||
    inertia.y <= 0 || AutoMovieGeometryMath.overflowsBinary64(inertia.y) || AutoMovieGeometryMath.overflowsBinary64(1 / inertia.y) ||
    inertia.z <= 0 || AutoMovieGeometryMath.overflowsBinary64(inertia.z) || AutoMovieGeometryMath.overflowsBinary64(1 / inertia.z)
  )) throw new RangeError("Mass, principal moments and their reciprocals must be positive and representable.");
  const zero: Vector = { x: 0, y: 0, z: 0 };
  return {
    ...structuredClone(source),
    index,
    axes: [],
    inertia: { ...inertia },
    inverseInertia: mass === null
      ? zero
      : { x: 1 / inertia.x, y: 1 / inertia.y, z: 1 / inertia.z },
    inverseMass: mass === null ? 0 : 1 / mass,
    velocity: zero,
    spin: zero,
    count: 0,
    torque: zero,
    change: zero,
  };
}
