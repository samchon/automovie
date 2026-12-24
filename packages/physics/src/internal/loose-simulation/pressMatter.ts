import type { ILooseContact } from "./ILooseContact";
import type { ILooseRule } from "./ILooseRule";
import { prepareLayers } from "./prepareLayers";

/** What two things do that overlap. */
interface IPress {
  /** Newtons with which both push each other. */
  readonly force: number;

  /** Metres by which the next newton moves both on. */
  readonly give: number;

  /** Metres of the depth by which the first of both gives way. The push acts there. */
  readonly first: number;
}

/**
 * Find with which force two things push each other that overlap by a depth.
 *
 * Layers that lie on each other carry the same pressure, and their depths add up. So the
 * depth is a rising function of the pressure, straight between the rows of all layers, and
 * the pressure at a depth is found in one of its straight parts. What the pair gives beside
 * its layers follows the force alone, and each point takes its part of that force.
 *
 * Without a layer nobody tells which side gives way, and both count alike.
 *
 * @param rule What gives way.
 * @param firm Metres for each newton that a firm surface gives, chosen by the steps.
 * @param contact Square metres over which both lie on each other there, and its part of all.
 * @param depth Metres by which both overlap, above 0.
 * @reference Johnson, Contact Mechanics, 1985, section 4.3: an elastic foundation, whose
 *   pressure at a place follows from the depth there alone. Two layers with one pressure whose
 *   depths add up, and the place of the push between them: Simbody,
 *   `ElasticFoundationForce.cpp`, `processOneMesh`.
 */
export function pressMatter({ give, layers }: Pick<ILooseRule, "give" | "layers">, firm: number, { area, part }: Pick<ILooseContact, "area" | "part">, depth: number): IPress {
  if (layers.length === 0) {
    const own: number = give ?? firm;
    return { force: depth / own, give: own, first: depth / 2 };
  }
  const own: number = (((give ?? 0) + firm) * area) / part;
  const { pressures, reach } = prepareLayers(layers);
  function sum([first, second]: readonly [number, number], pressure: number): number {
    return first + second + own * pressure;
  }
  let [from, low]: [number, number] = [0, 0];
  let before: readonly [number, number] = [0, 0];
  for (const pressure of pressures) {
    const [least, most] = [reach(pressure, false), reach(pressure, true)];
    const [near, far]: [number, number] = [sum(least, pressure), sum(most, pressure)];
    // A layer may give way at one pressure from one depth to another.
    if (depth <= far && depth > near)
      return { force: pressure * area, give: depth / (pressure * area), first: least[0] + ((most[0] - least[0]) * (depth - near)) / (far - near) };
    if (depth <= near && near > low) {
      const share: number = (depth - low) / (near - low);
      return { force: (from + share * (pressure - from)) * area, give: (near - low) / ((pressure - from) * area), first: before[0] + share * (least[0] - before[0]) };
    }
    [from, low, before] = [pressure, far, most];
  }
  return { force: (from + (depth - low) / own) * area, give: own / area, first: before[0] };
}
