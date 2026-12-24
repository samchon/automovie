import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseStep } from "./ILooseStep";
import { isEased } from "./isEased";
import { isSoft } from "./isSoft";
import { namePart } from "./namePart";

/** One side of a touch. */
interface ISide {
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** Name of its material. */
  readonly material: string;
}

/**
 * Tell which numbers of a touch were taken because its materials do not tell them, or do not agree,
 * once for each pair and number.
 *
 * The friction counts in every touch. The share of the speed that is left counts only in an impact,
 * and in matter that gives way and does not tell in which time its compression runs out.
 */
export function tellGuesses({ cords, solids, report }: ILooseCase, { touches, hits, strikes, second }: ILooseStep): void {
  function sideOf(solid: number): ISide {
    const { part, material, solid: { material: name } } = solids[solid];
    return { part, material: material?.id ?? name };
  }
  function tell(one: ISide, other: ISide, { guesses }: ILooseRule, wanted: "friction" | "restitution"): void {
    for (const { field, value, stated } of guesses) {
      if (field !== wanted || !report.once(`guess/${field}/${one.material}/${other.material}/${namePart(one.part)}/${namePart(other.part)}`)) continue;
      const pair: string = `${namePart(one.part)} of "${one.material}" meets ${namePart(other.part)} of "${other.material}" at second ${second}`;
      if (stated)
        report.tell("conflict", stated, `one ${field} for a pair of materials`, `${pair}, and the two materials state a ${field} of ${stated[0]} and ${stated[1]} about each other. ${value} is taken.`, "Let one of them state it, or both the same.");
      else
        report.tell("missing", [second, value], `the ${field} of both materials, or a stated one`, `${pair}, and their ${field} is not known. ${value} is assumed.`, `State the ${field} of both materials, or what the pair does.`);
    }
  }
  for (const { pair: { cord, solid, rule } } of touches) {
    if (rule.kind !== "meets") continue;
    const { part, material, cord: { material: name } } = cords[cord];
    tell({ part, material: material?.id ?? name }, sideOf(solid), rule, "friction");
    if (rule.stated && rule.restitution > 0 && !isSoft(rule) && report.once(`rebound/${rule.statement}`))
      report.tell("uncalculated", [rule.statement, rule.restitution], "a restitution of 0 for a cord on something firm", `Statement ${rule.statement} lets ${namePart(part)} rebound from ${namePart(solids[solid].part)} with ${rule.restitution} of its speed. A cord does not rebound here yet, so it stays there.`, "State a restitution of 0, or a compliance.");
  }
  for (const { meet: { a, b, rule }, first, sinks } of hits) {
    if (rule.kind !== "meets") continue;
    tell(sideOf(a), sideOf(b), rule, "friction");
    if (isSoft(rule) && !isEased(rule.sides, first, sinks)) tell(sideOf(a), sideOf(b), rule, "restitution");
  }
  for (const { meet: { a, b, rule } } of strikes) tell(sideOf(a), sideOf(b), rule, "restitution");
}
