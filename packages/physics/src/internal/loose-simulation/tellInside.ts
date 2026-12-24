import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseStep } from "./ILooseStep";

/**
 * Tell once for each rigid body and field that its centre came inside the body, where the pull on the
 * shape is not calculated and that on an even ball of the same volume is taken.
 */
export function tellInside({ rigids, report }: ILooseCase, { state, second }: ILooseStep): void {
  for (const [number, { body, link, shape, outside }] of rigids.entries())
    for (const { type, statement, over } of outside?.limits ?? []) {
      const key: string = `inside/${statement}/${body}/${link}`;
      if (type !== "inside" || report.knows(key)) continue;
      if (!(over(second, writeRoot(shape, second, state.rigids.subarray(STATE * number, STATE * (number + 1)), 1)) > 0)) continue;
      report.once(key);
      report.tell("uncalculated", [statement, second], "a centre outside the body", `The centre of the field of statement ${statement} is inside link ${link} of body ${body} at second ${second}. The pull on its shape is not calculated there, and that on an even ball of its volume is taken.`, "Keep the body away from the centre, or give the field an even part alone.");
    }
}
