import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { ILooseContact } from "./ILooseContact";

/**
 * Read over which area two solids lie on each other at a point, and how it grows with the depth.
 *
 * The outline of what touches is rounded by a radius, so its edge goes in as a quarter of a
 * cylinder and its corners together as a ball. The area here is the even one that carries the
 * same load under the whole depth, where the pressure grows evenly with the depth. A sharp
 * corner or edge that goes in alone opens as far as it is deep.
 *
 * @param depth Metres, above 0.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: a round body and a cylinder on an
 *   elastic foundation, whose pressure at each place follows from the depth there alone.
 */
export function areaOfContact({ area, edge, round, radius }: Pick<ILooseContact, "area" | "edge" | "round" | "radius">, depth: number): { readonly area: number; readonly growth: number } {
  if (radius === 0) return round === 1 ? { area: area + Math.PI * depth * depth, growth: 2 * Math.PI * depth } : { area, growth: 0 };
  // Half of the width that is in touch.
  const wide: number = depth < radius ? Math.sqrt(depth * (2 * radius - depth)) : radius;
  const rest: number = Math.max(0, radius - depth);
  // What a cylinder of one metre and a ball push away.
  const long: number = 2 * wide * (depth - radius) + wide * rest + radius * radius * Math3.atan2(wide, rest);
  const ball: number = depth < radius ? (Math.PI * depth * depth * (3 * radius - depth)) / 3 : Math.PI * radius * radius * (depth - radius / 3);
  return {
    area: area + ((edge / 2) * long + round * ball) / depth,
    growth: ((edge / 2) * (2 * wide - long / depth) + round * (Math.PI * wide * wide - ball / depth)) / depth,
  };
}
