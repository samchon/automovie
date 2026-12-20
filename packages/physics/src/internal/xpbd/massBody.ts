import { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";
import { representable } from "./representable";

export function massBody(
  source: Pick<IBody, "center" | "orientation" | "mass" | "friction" | "restitution" | "shape" | "halfExtents">,
  index: number,
  inertia: Vector,
): IBody {
  const { mass, orientation, friction } = source;
  const issues = new AutoMovieGeometryViolationCollector();
  issues.unitQuaternion("orientation", orientation, "principal frame");
  if (issues.items.length || !representable(orientation) || !(Math.abs(orientation.w) <= Number.MAX_VALUE) ||
      !representable(source.center) || !(friction >= 0 && friction <= Number.MAX_VALUE))
    throw new RangeError("Invalid centre, friction or principal frame.");
  if (source.restitution !== 0) throw new RangeError("This XPBD contact pass requires zero restitution.");
  if (mass !== null && ![mass, inertia.x, inertia.y, inertia.z].every(
    (n) => n > 0 && n <= Number.MAX_VALUE && 1 / n <= Number.MAX_VALUE,
  )) throw new RangeError("Mass, principal moments and their reciprocals must be positive and representable.");
  const zero: Vector = { x: 0, y: 0, z: 0 };
  return {
    ...structuredClone(source), index, axes: [], inertia: { ...inertia },
    inverseInertia: mass === null ? zero : { x: 1 / inertia.x, y: 1 / inertia.y, z: 1 / inertia.z },
    inverseMass: mass === null ? 0 : 1 / mass,
    velocity: zero, spin: zero, count: 0, torque: zero, change: zero,
  };
}
