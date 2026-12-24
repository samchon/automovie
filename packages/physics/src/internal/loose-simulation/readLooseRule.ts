import type { IAutoMovieRigMaterial, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSide } from "./ILooseSide";
import { LOOSE } from "./LOOSE";
import { namesPart } from "./namesPart";
import { readDampingRatio } from "./readDampingRatio";
import { readMaterialPair } from "./readMaterialPair";

/**
 * Read what two parts do where they meet at a second.
 *
 * The last statement that names both counts. Without one it is what both materials say. A
 * number that they do not tell stays unknown, and is refused only when the two really meet.
 *
 * Matter that gives way takes up a blow over its depth. What it loses there follows from the time
 * in which its compression runs out, and only without one from the share of the speed. A share
 * that somebody stated for the pair comes before both.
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
  const rolling: number = (first?.rolling ?? 0) + (second?.rolling ?? 0);
  if (named) {
    const { statement, response, resists, breaks } = named;
    if (typeof response !== "string") {
      const { friction, restitution, stated, compliance } = response;
      // A give that the statement does not know is still that of the materials.
      const soft: ISoftness = compliance === null ? readSoftness(first, second, stated) : { give: compliance || null, layers: [], sides: null };
      return { success: true, value: { statement, kind: "meets", friction, restitution, stated, ratio: readDampingRatio(restitution), ...soft, rolling, resists: 0, breaks: null } };
    }
    return {
      success: true,
      value: {
        statement, kind: response, friction: null, restitution: null, stated: false, ratio: 0, give: null, layers: [], sides: null, rolling: 0,
        resists: response === "passes" ? resists ?? 0 : 0, breaks,
      },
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
  return { success: true, value: { statement: -1, kind: "meets", friction, restitution, stated: false, ratio: readDampingRatio(restitution ?? 0), ...readSoftness(first, second, false), rolling, resists: 0, breaks: null } };
}

/** What of a rule tells how both give way. */
type ISoftness = Pick<ILooseRule, "give" | "layers" | "sides">;

/**
 * Read by how much both materials give way.
 *
 * Beside a measured layer an unknown side counts as firm, because the layer gives far more
 * than what nobody measured.
 *
 * @param stated Whether somebody stated what the pair loses, so that no material tells it.
 */
function readSoftness(first: IAutoMovieRigMaterial | null, second: IAutoMovieRigMaterial | null, stated: boolean): ISoftness {
  function sideOf(material: IAutoMovieRigMaterial | null): ILooseSide {
    return { compliance: material?.compliance ?? 0, most: material?.maximumCompression ?? Infinity, damping: stated ? null : material?.damping ?? null };
  }
  const sides: readonly [ILooseSide, ILooseSide] = [sideOf(first), sideOf(second)];
  const layers: readonly ILooseLayer[] = [first?.pressed, second?.pressed].flatMap((pressed, side): ILooseLayer[] => (pressed ? [{ side: side === 0 ? 0 : 1, pressed }] : []));
  if (layers.length > 0) return { give: (first?.compliance ?? 0) + (second?.compliance ?? 0) || null, layers, sides };
  return { give: first?.compliance === undefined || second?.compliance === undefined ? null : first.compliance + second.compliance || null, layers, sides };
}
