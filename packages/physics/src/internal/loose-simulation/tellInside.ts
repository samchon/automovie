import { STATE } from "../free-flight/STATE";
import { writeRoot } from "../free-flight/writeRoot";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseStep } from "./ILooseStep";

/**
 * Tell once for each rigid body and field that its centre came within a link whose solids bound no volume,
 * where the mass is assumed to lie at the centre of mass.
 */
export function tellInside(
  { rigids, report }: ILooseCase,
  { state, second }: ILooseStep,
): void {
  for (
    const [number, { body, link, shape, outside, watch }] of
    rigids.entries()
  )
    for (const { type, statement, over } of outside?.limits ?? []) {
      const key: string = `inside/${statement}/${body}/${link}`;
      if (type !== "inside" || report.knows(key)) continue;
      watch?.(state.rigids, state.places);
      if (
        !(over(second, writeRoot(shape, second, state.rigids.subarray(STATE * number, STATE * (number + 1)), 1)) >
        0)
      )
        continue;
      report.once(key);
      report.tell(
        "missing",
        [statement, second],
        "solids that bound a volume",
        `The centre of the field of statement ${statement} is within link ${link} of body ${body} at second ${second}, and no solid of that link bounds a volume, so nothing tells how its mass is spread. It is assumed to lie at the centre of mass.`,
        "Close a mesh of the link, or give it a solid with a volume.",
      );
    }
}
