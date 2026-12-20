import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { COS_TEN_DEGREES } from "./COS_TEN_DEGREES";

/**
 * Read drag and lift on a surface element in world newtons.
 *
 * Adapted from Bullet d3afe76132fc, btSoftBody::addAeroForceToFace (zlib).
 */
export function readWindElementForce(
  element: AutoMoviePhysicsWind.IElement,
): IAutoMovieVector3 {
  const vx: number = element.velocity.x - element.air.x;
  const vy: number = element.velocity.y - element.air.y;
  const vz: number = element.velocity.z - element.air.z;
  const speed: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
  const facing: number =
    speed === 0
      ? 0
      : (element.normal.x * vx +
          element.normal.y * vy +
          element.normal.z * vz) /
        speed;
  if (facing === 0 || (facing < 0 && element.twoSided === false))
    return { x: 0, y: 0, z: 0 };
  // Two-sided, the normal turns to face the flow, so n·v̂ = |facing|.
  const sense: number = facing < 0 ? -1 : 1;
  const along: number = Math.abs(facing);
  const pressure: number =
    0.5 *
    (element.density ?? AIR_DENSITY) *
    speed *
    element.area;
  const drag: number = -element.drag * pressure * along;
  // (n × v̂) × v̂ = (n·v̂) v̂ − n, of length sin, scaled by sin.
  const lift: number =
    along < COS_TEN_DEGREES
      ? element.lift * pressure * Math.sqrt(1 - along * along)
      : 0;
  return {
    x: drag * vx + lift * (along * vx - sense * element.normal.x * speed),
    y: drag * vy + lift * (along * vy - sense * element.normal.y * speed),
    z: drag * vz + lift * (along * vz - sense * element.normal.z * speed),
  };
}
