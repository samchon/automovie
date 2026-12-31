import { STATE } from "../free-flight/STATE";
import type { IPassing } from "../influence/IPassing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseStep } from "./ILooseStep";
import { findStepPassing } from "./findStepPassing";
import { keyInside } from "./keyInside";
import { readStepBegin } from "./readStepBegin";
import { tellCentre } from "./tellCentre";
import { tellOpenLimit } from "./tellOpenLimit";

/**
 * Tell once for each rigid body and field that its centre came within a link whose solids bound no volume,
 * where the mass is assumed to lie at the centre of mass.
 *
 * @param begun States of the rigid bodies at the begin of the step.
 * @param settles Whether only the place of rest is wanted. Then nobody asks for the way to it.
 */
export function tellInside(
  { rigids, report }: ILooseCase,
  { state, second, length, isEven = false }: ILooseStep,
  begun: Float64Array,
  settles: boolean,
): void {
  for (const [number, rigid] of rigids.entries()) {
    const { shape, outside, watch } = rigid;
    for (const limit of outside?.limits ?? []) {
      const { type, statement } = limit;
      if (type !== "inside" || report.knows(keyInside(rigid, statement))) continue;
      watch?.(state.rigids, state.places);
      const { second: found, open }: IPassing = findStepPassing(
        shape,
        limit,
        readStepBegin(begun, state.rigids, number, isEven),
        state.rigids.subarray(STATE * number, STATE * (number + 1)),
        second - length,
        second,
      );
      if (open !== null && !settles)
        tellOpenLimit(report, { type, statement, second: open });
      if (found !== null) tellCentre(report, rigid, statement, found);
    }
  }
}
