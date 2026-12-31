import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseGuess } from "./ILooseGuess";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import { readMaterialPair } from "./readMaterialPair";
import { readSlidingPair } from "./readSlidingPair";
import { readSoftness } from "./readSoftness";
import { returnOfLayers } from "./returnOfLayers";

/**
 * Dimensionless defaults when neither material states friction or restitution.
 * Both are recorded in `guesses` and reported as findings when the pair meets:
 * `friction = 0.5` is the midpoint of typical dry-solid static friction
 * coefficients (`0.3–0.7`, Beer, Johnston, Mazurek, Cornwell & Self, *Vector
 * Mechanics for Engineers: Statics*, 11th ed., ch. 8, Table 8.1), and
 * `restitution = 0` is a purely inelastic impact. Both are dimensionless and
 * invariant under length, mass, and time unit rescaling.
 */
const ASSUMED: Readonly<Record<"friction" | "restitution", number>> = {
  friction: 1 / 2,
  restitution: 0,
};

/** Read the material law without preparing a solver for a single impact. */
export function readMaterialResponse(
  first: IAutoMovieRigMaterial | null,
  second: IAutoMovieRigMaterial | null,
  own: AutoMoviePhysicsLooseSimulation.IMeets | null,
  soft: ILooseRuleCache.ISoft = readSoftness(first, second, own?.restitution !== undefined),
  cache?: ILooseRuleCache,
): Pick<ILooseRule, "friction" | "sliding" | "restitution" | "guesses" | "stated"> & ILooseRuleCache.ISoft {
  const stated = own?.restitution !== undefined;
  /** Share of the speed that measured matter gives back at most. */
  let returned: number | null = null;
  if (!stated && soft.layers.length > 0) {
    const known = cache?.returns?.get(soft.layers);
    if (known === undefined) {
      returned = returnOfLayers(soft.layers);
      if (cache) (cache.returns ??= new Map()).set(soft.layers, returned);
    } else returned = known;
  }
  const guesses: ILooseGuess[] = [];
  const moving = own?.friction === undefined ? readSlidingPair(first, second) : null;
  // One stated friction counts for a touch that slides too.
  const slides: number | null = own?.friction !== undefined
    ? null
    : typeof moving === "object"
      ? (moving?.[0] ?? null)
      : moving;
  function read(field: "friction" | "restitution"): number {
    if (own?.[field] !== undefined) return own[field];
    const found: number | null | readonly [number, number] = readMaterialPair(
      first,
      second,
      field,
    );
    const most: number | null = field === "restitution" ? returned : null;
    if (most !== null && (found === null || typeof found === "number"))
      return Math.min(found ?? first?.restitution ?? second?.restitution ?? 1, most);
    if (typeof found === "number") return found;
    const value: number = found
      ? Math.min(found[0], most ?? Infinity)
      : (first?.[field] ?? second?.[field] ?? (field === "friction" ? slides : null) ?? ASSUMED[field]);
    guesses.push({ field, value, stated: found });
    return value;
  }
  const [friction, restitution]: readonly number[] = [
    read("friction"),
    read("restitution"),
  ];
  if (slides !== null && typeof moving === "object")
    guesses.push({ field: "sliding", value: slides, stated: moving });
  if (slides !== null && slides > friction)
    guesses.push({ field: "order", value: friction, stated: [friction, slides] });
  return {
    friction,
    sliding: Math.min(slides ?? friction, friction),
    restitution,
    guesses,
    stated,
    ...soft,
    // The time in which a compression runs out does not know of the work that stays in it.
    ...(returned !== null && soft.sides
      ? { sides: [{ ...soft.sides[0], damping: null }, { ...soft.sides[1], damping: null }] as const }
      : {}),
  };
}
