import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseGuess } from "./ILooseGuess";
import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSide } from "./ILooseSide";
import { namesPart } from "./namesPart";
import { readDampingRatio } from "./readDampingRatio";
import { readMaterialPair } from "./readMaterialPair";

/**
 * What counts where neither material tells a number. Both are guesses, and a finding names them once
 * the two meet: a friction in the middle of what dry solids have, and a blow that keeps nothing.
 */
const ASSUMED: Readonly<Record<ILooseGuess["field"], number>> = { friction: 1 / 2, restitution: 0 };

/**
 * Read what two parts do where they meet at a second.
 *
 * The last statement that names both counts. Without one it is what both materials say. Where only
 * one of them tells a number it counts for both, and where they contradict each other the first
 * does. What is taken so is kept as a guess, and is told only when the two really meet.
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
): ILooseRule {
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
      return { statement, kind: "meets", friction, restitution, guesses: [], stated, ratio: readDampingRatio(restitution), ...soft, rolling, resists: 0, breaks: null };
    }
    return {
      statement, kind: response, friction: 0, restitution: 0, guesses: [], stated: false, ratio: 0, give: null, layers: [], sides: null, rolling: 0,
      resists: response === "passes" ? resists ?? 0 : 0, breaks,
    };
  }
  const guesses: ILooseGuess[] = [];
  function read(field: ILooseGuess["field"]): number {
    const found: number | null | readonly [number, number] = readMaterialPair(first, second, field);
    if (typeof found === "number") return found;
    const value: number = found ? found[0] : first?.[field] ?? second?.[field] ?? ASSUMED[field];
    guesses.push({ field, value, stated: found });
    return value;
  }
  const [friction, restitution]: readonly number[] = [read("friction"), read("restitution")];
  return { statement: -1, kind: "meets", friction, restitution, guesses, stated: false, ratio: readDampingRatio(restitution), ...readSoftness(first, second, false), rolling, resists: 0, breaks: null };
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
