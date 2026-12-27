import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGuess } from "./ILooseGuess";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseStep } from "./ILooseStep";
import { isEased } from "./isEased";
import { isSoft } from "./isSoft";
import { namePart } from "./namePart";

/**
 * Tell which numbers of a touch were taken because its materials do not tell them, or do not agree,
 * once for each pair and number.
 *
 * Both frictions count in every touch. The share of the speed that is left counts only in an impact,
 * and in matter that gives way and does not tell in which time its compression runs out.
 */
export function tellGuesses(
  { matters, solids, report }: ILooseCase,
  { touches, laps, hits, strikes, second }: ILooseStep,
): void {
  function sideOf(solid: number): ISide {
    const { part, material, solid: { material: name } } = solids[solid];
    return { part, material: material?.id ?? name };
  }
  function tell(
    one: ISide,
    other: ISide,
    { guesses }: ILooseRule,
    wanted: "friction" | "restitution",
  ): void {
    for (const { field, value, stated } of guesses) {
      if (
        (field ===
        "restitution") !== (wanted ===
        "restitution") ||
        !report.once(`guess/${field}/${one.material}/${other.material}/${namePart(one.part)}/${namePart(other.part)}`)
      )
        continue;
      const pair: string = `${namePart(one.part)} of "${one.material}" meets ${namePart(other.part)} of "${other.material}" at second ${second}`;
      if (stated && field === "order")
        report.tell("conflict", stated, "a friction in motion that is not above that at rest", `${pair}, with a friction of ${stated[0]} at rest and of ${stated[1]} in motion, so the touch would let go and hold in turns. ${value} counts for both.`, "Give the friction in motion a number that is at most that at rest.");
      else if (stated)
        report.tell("conflict", stated, `one ${nameOf(field)} for a pair of materials`, `${pair}, and the two materials state a ${nameOf(field)} of ${stated[0]} and ${stated[1]} about each other. ${value} is taken.`, "Let one of them state it, or both the same.");
      else
        report.tell("missing", [second, value], `the ${field} of both materials, or a stated one`, `${pair}, and their ${field} is not known. ${value} is assumed.`, `State the ${field} of both materials, or what the pair does.`);
    }
  }
  function sideOfMatter(matter: number, kind: number): ISide {
    const { part, materials } = matters[matter];
    return { part, material: materials[kind].id };
  }
  for (
    const { pair: { cord, solid, rule, kind = 0 }, strikes: jumps } of
    touches
  ) {
    if (rule.kind !== "meets") continue;
    tell(sideOfMatter(cord, kind), sideOf(solid), rule, "friction");
    if (jumps)
      tell(sideOfMatter(cord, kind), sideOf(solid), rule, "restitution");
  }
  for (
    const { pair: { cross: { first, second: other, rule, kinds: [own, against] = [
      0, 0,
    ] } }, strikes: jumps } of
    laps
  ) {
    if (rule.kind !== "meets") continue;
    const [a, b]: readonly [ISide, ISide] = [
      sideOfMatter(first, own),
      sideOfMatter(other, against),
    ];
    tell(a, b, rule, "friction");
    if (jumps) tell(a, b, rule, "restitution");
  }
  for (const { meet: { a, b, rule }, first, sinks } of hits) {
    if (rule.kind !== "meets") continue;
    tell(sideOf(a), sideOf(b), rule, "friction");
    if (isSoft(rule) && !isEased(rule.sides, first, sinks))
      tell(sideOf(a), sideOf(b), rule, "restitution");
  }
  for (const { meet: { a, b, rule } } of strikes)
    if (rule.kind === "meets") tell(sideOf(a), sideOf(b), rule, "restitution");
}

function nameOf(field: ILooseGuess["field"]): string {
  return field === "sliding" ? "friction in motion" : field;
}

/** One side of a touch. */
interface ISide {
  readonly part: AutoMoviePhysicsLooseSimulation.IPart;

  /** Name of its material. */
  readonly material: string;
}
