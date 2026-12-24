import type { IAutoMovieRigMaterial, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseRule } from "./ILooseRule";
import { LOOSE } from "./LOOSE";
import { namesPart } from "./namesPart";
import { readMaterialPair } from "./readMaterialPair";

/**
 * Read what two parts do where they meet at a second.
 *
 * The last statement that names both counts. Without one it is what both materials say. A
 * number that they do not tell stays unknown, and is refused only when the two really meet.
 */
export function readLooseRule(
  contacts: readonly AutoMoviePhysicsLooseSimulation.IContact[],
  a: AutoMoviePhysicsLooseSimulation.IPart,
  b: AutoMoviePhysicsLooseSimulation.IPart,
  first: IAutoMovieRigMaterial | null,
  second: IAutoMovieRigMaterial | null,
  at: number,
): IAutoMovieStagingResult<ILooseRule> {
  const named: AutoMoviePhysicsLooseSimulation.IContact | undefined = [...contacts].reverse().find((one) =>
    at >= one.during.start && at < one.during.end
    && ((namesPart(one.a, a) && namesPart(one.b, b)) || (namesPart(one.a, b) && namesPart(one.b, a))));
  if (named) {
    const { statement, response, resists, breaks } = named;
    if (typeof response !== "string") {
      const { friction, restitution, stated, compliance } = response;
      return { success: true, value: { statement, kind: "meets", friction, restitution, stated, give: compliance || null, resists: 0, breaks: null } };
    }
    return {
      success: true,
      value: { statement, kind: response, friction: null, restitution: null, stated: false, give: null, resists: response === "passes" ? resists ?? 0 : 0, breaks },
    };
  }
  const read: (number | null)[] = [];
  for (const field of ["friction", "restitution"] as const) {
    const value: number | null | readonly [number, number] = readMaterialPair(first, second, field);
    if (value !== null && typeof value !== "number")
      return refuseInfluence(LOOSE, "conflict", value, `one ${field} for a pair of materials`, `Material "${first!.id}" states a ${field} of ${value[0]} against "${second!.id}", which states ${value[1]}.`, "Let one of them state it, or both the same.");
    read.push(value);
  }
  const [friction, restitution]: readonly (number | null)[] = read;
  const give: number | null = first?.compliance === undefined || second?.compliance === undefined ? null : first.compliance + second.compliance;
  return { success: true, value: { statement: -1, kind: "meets", friction, restitution, stated: false, give: give || null, resists: 0, breaks: null } };
}
