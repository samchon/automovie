import { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBody } from "./IBody";
import type { IBox } from "./IBox";

// Uniform solid box about its centre, qu3e 1f519c95 src/collision/q3Box.cpp:143-164.
// The physical scene may supply measured principal moments instead.
export function boxBody(source: IBox, index: number, moments?: Vector): IBody {
  const { mass, halfExtents: { x, y, z }, orientation, friction } = source;
  const issues = new AutoMovieGeometryViolationCollector();
  issues.unitQuaternion("orientation", orientation, "box orientation");
  if (issues.items.length || !(x > 0 && y > 0 && z > 0 && friction >= 0 &&
      (mass === null || mass > 0))) throw new RangeError("Invalid box dimensions, mass, friction or rotation.");
  if (source.restitution !== 0) throw new RangeError("This XPBD contact pass requires zero restitution.");
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const inertia: Vector = moments ?? (mass === null ? zero : {
    x: mass * (y * y + z * z) / 3,
    y: mass * (z * z + x * x) / 3,
    z: mass * (x * x + y * y) / 3,
  });
  if (mass !== null && !(inertia.x > 0 && inertia.y > 0 && inertia.z > 0))
    throw new RangeError("The dynamic box needs positive principal moments.");
  return {
    ...structuredClone(source), index, axes: [], inertia: { ...inertia },
    inverseInertia: mass === null ? zero : { x: 1 / inertia.x, y: 1 / inertia.y, z: 1 / inertia.z },
    inverseMass: mass === null ? 0 : 1 / mass,
    velocity: zero, spin: zero, count: 0, torque: zero, change: zero,
  };
}
