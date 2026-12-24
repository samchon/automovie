import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { ILooseRule } from "./ILooseRule";

/** Pressure and depth at the ends of the straight parts of a measured layer. */
type IKnots = readonly (readonly [pressure: number, depth: number])[];

/**
 * Find with which force two things push each other that overlap by a depth.
 *
 * Layers that lie on each other carry the same pressure, and their depths add up. So the
 * depth is a rising function of the pressure, straight between the rows of all layers, and
 * the pressure at a depth is found in one of its straight parts. What the pair gives beside
 * its layers follows the force alone.
 *
 * @param rule What gives way.
 * @param firm Metres for each newton that a firm surface gives, chosen by the steps.
 * @param area Square metres over which both lie on each other there.
 * @param depth Metres by which both overlap, above 0.
 * @returns The force, and the metres by which the next newton moves both on.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: an elastic foundation, whose
 *   pressure at a place follows from the depth there alone.
 */
export function pressMatter({ give, layers }: Pick<ILooseRule, "give" | "layers">, firm: number, area: number, depth: number): { readonly force: number; readonly give: number } {
  if (layers.length === 0) {
    const own: number = give ?? firm;
    return { force: depth / own, give: own };
  }
  const own: number = ((give ?? 0) + firm) * area;
  const all: readonly IKnots[] = layers.map(listKnots);
  const pressures: readonly number[] = [...new Set(all.flatMap((knots) => knots.map(([pressure]) => pressure)))].sort((a, b) => a - b);
  function reach(pressure: number, last: boolean): number {
    return all.reduce((sum, knots) => sum + readDepth(knots, pressure, last), own * pressure);
  }
  let [from, low]: [number, number] = [0, 0];
  for (const pressure of pressures) {
    const [near, far]: [number, number] = [reach(pressure, false), reach(pressure, true)];
    // A layer may give way at one pressure from one depth to another.
    if (depth <= far && depth > near) return { force: pressure * area, give: depth / (pressure * area) };
    if (depth <= near && near > low) {
      const rise: number = (pressure - from) / (near - low);
      return { force: (from + rise * (depth - low)) * area, give: 1 / (rise * area) };
    }
    [from, low] = [pressure, far];
  }
  return { force: (from + (depth - low) / own) * area, give: own / area };
}

/** From nothing through the rows to the depth that no force passes. */
function listKnots({ area, rows, greatest }: IAutoMovieRigMaterial.IPressed): IKnots {
  const knots: [number, number][] = [[0, 0], ...rows.map(({ force, depth }): [number, number] => [force / area, depth])];
  const [[before, near], [last, far]] = [knots[knots.length - 2], knots[knots.length - 1]];
  if (greatest > far) knots.push([last + ((last - before) / (far - near)) * (greatest - far), greatest]);
  return knots;
}

/** Depth of a layer under a pressure: the least or the greatest one that it has there. */
function readDepth(knots: IKnots, pressure: number, last: boolean): number {
  let depth: number = 0;
  for (let k: number = 1; k < knots.length; ++k) {
    const [[from, near], [to, far]] = [knots[k - 1], knots[k]];
    if (pressure >= to) {
      if (pressure > to || last || to > from) depth = far;
    } else if (pressure > from) return near + ((far - near) * (pressure - from)) / (to - from);
  }
  return depth;
}
