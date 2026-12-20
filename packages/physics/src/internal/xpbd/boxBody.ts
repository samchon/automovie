import type { IBody } from "./IBody";
import type { IBox } from "./IBox";
import { massBody } from "./massBody";
import { representable } from "./representable";

// Uniform solid box about its centre, qu3e 1f519c95 src/collision/q3Box.cpp:143-164.
export function boxBody(source: IBox, index: number): IBody {
  const { mass, halfExtents: { x, y, z } } = source;
  if (!representable(source.halfExtents) || !(x > 0 && y > 0 && z > 0))
    throw new RangeError("Invalid box dimensions.");
  return massBody(source, index, mass === null ? { x: 0, y: 0, z: 0 } : {
    x: mass * (y * y + z * z) / 3,
    y: mass * (z * z + x * x) / 3,
    z: mass * (x * x + y * y) / 3,
  });
}
