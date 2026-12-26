import type {
  IAutoMovieRigMaterial,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import type { ILooseRule } from "../loose-simulation/ILooseRule";
import { readLooseRule } from "../loose-simulation/readLooseRule";

/**
 * Read the answer of a pair from its materials and from what the author states of it.
 *
 * It is the rule of things that move by themselves, so a pair answers alike whether something
 * leads it or not. Each number that no side tells, or that both tell differently, is named.
 */
export function readResponse(
  { a, b, friction, rebound }: AutoMoviePhysicsImpact.IPair,
): IAutoMovieStagingResult<AutoMoviePhysicsImpact.IResponse, AutoMoviePhysicsImpact.IResponse> {
  const one: IPart = { body: 0, link: 0, loose: null };
  const other: IPart = { body: 1, link: 0, loose: null };
  const rule: ILooseRule = readLooseRule(
    [
      {
        statement: -1,
        a: [one],
        b: [other],
        during: { start: 0, end: 1 },
        resists: null,
        breaks: null,
        response: {
          type: "meets",
          ...(friction === undefined ? {} : { friction }),
          ...(rebound === undefined ? {} : { restitution: rebound }),
        },
      },
    ],
    one,
    other,
    a,
    b,
    0,
  );
  const names: string = `"${nameOf(a)}" and "${nameOf(b)}"`;
  const told: readonly IFinding[] = rule.guesses.map((
    { field, value, stated },
  ) => {
    if (stated === null)
      return createFinding(
        "AutoMoviePhysicsImpact.respond", "missing", value, `The ${field} of both materials, or a stated one`,
        `The ${field} between ${names} is not known. ${value} is assumed.`, `State the ${field} of both materials, or what the pair does.`,
      );
    if (field === "order")
      return createFinding(
        "AutoMoviePhysicsImpact.respond", "conflict", stated, "A friction in motion that is not above that at rest",
        `Between ${names} the friction is ${stated[0]} at rest and ${stated[1]} in motion, so a touch would let go and hold in turns. ${value} counts for both.`,
        "Give the friction in motion a number that is at most that at rest.",
      );
    return createFinding(
      "AutoMoviePhysicsImpact.respond", "conflict", stated, `One ${field} for a pair of materials`,
      `${names} state a ${field} of ${stated[0]} and ${stated[1]} about each other. ${value} is taken.`, "Let one of them state it, or both the same.",
    );
  });
  const [layer, second] = rule.layers;
  const allTold: IFinding[] = [...told];
  if (layer !== undefined && second !== undefined)
    allTold.push(
      createFinding(
        "AutoMoviePhysicsImpact.respond",
        "missing",
        null,
        "at most one material with measured press rows in a single-layer response",
        `Both ${names} define layered press tables; a single-layer press table cannot represent two layers in series, so pressed is returned as null.`,
        "Use AutoMoviePhysicsPressing.press to evaluate both layered materials together.",
      ),
    );
  const usesDashpot: boolean =
    (rule.give !== null || rule.layers.length > 0) &&
    (rule.sides === null ||
      (rule.sides[0].damping === null && rule.sides[1].damping === null));
  if (usesDashpot && rule.restitution < 1 / 32)
    allTold.push(
      createFinding(
        "AutoMoviePhysicsImpact.respond",
        "missing",
        rule.restitution,
        "a restitution at or above 1/32 for linear-dashpot compliant contact",
        `Between ${names} the compliant restitution ${rule.restitution} lies below the linear-dashpot floor 1/32 (where ζ → ∞ as e → 0); the damping ratio is solved at the floor 1/32 (< 0.1% rebound height).`,
        "State a material damping relaxation time or a restitution >= 1/32.",
      ),
    );
  return answerWith({
    friction: rule.friction, sliding: rule.sliding, restitution: rule.restitution, stated: rule.stated, compliance: rule.give,
    // The rows of two layers over each other are those of neither.
    pressed: layer !== undefined && second === undefined ? layer.pressed : null,
  }, allTold);
}

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

function nameOf(material: IAutoMovieRigMaterial | null): string {
  return material?.id ?? "no material";
}
