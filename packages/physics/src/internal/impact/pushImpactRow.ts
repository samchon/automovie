import type { IImpactBody } from "./IImpactBody";
import type { IImpactShare } from "./IImpactShare";

/**
 * Push along one row and collect what this does to the bodies that answer.
 *
 * @returns The part of the work of the push that its speeds before give, joules.
 */
export function pushImpactRow(
  prepared: readonly (IImpactBody | null)[],
  sides: readonly IImpactShare[],
  amount: number,
): number {
  let work: number = 0;
  if (amount === 0) return work;
  for (const { body, speed, read, moved, answers } of sides) {
    const one: IImpactBody | null = prepared[body];
    if (!one || !(answers ?? moved !== null)) continue;
    work += amount * speed;
    for (let at: number = 0; at < read.length; ++at) {
      one.push[at] += amount * read[at]!;
      if (moved) one.change[at] += amount * moved[at]!;
    }
  }
  return work;
}
