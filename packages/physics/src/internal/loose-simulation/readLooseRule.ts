import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { readSliding } from "../impact/readSliding";
import type { ILooseGuess } from "./ILooseGuess";
import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseSide } from "./ILooseSide";
import { namesPart } from "./namesPart";
import { prepareLayers } from "./prepareLayers";
import { prepareSides } from "./prepareSides";
import { readDampingRatio } from "./readDampingRatio";
import { readMaterialPair } from "./readMaterialPair";
import { readSlidingPair } from "./readSlidingPair";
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

/**
 * Read what two parts do where they meet at a second.
 *
 * The last statement that names both counts. Without one, and for every number that it leaves to
 * the materials, it is what both of these say. Where only
 * one of them tells a number it counts for both, and where they contradict each other the first
 * does. What is taken so is kept as a guess, and is told only when the two really meet. The friction
 * of a touch that slides is never above that of one that holds, which counts for both else.
 *
 * Matter that gives way takes up a blow over its depth. What it loses there follows from the time
 * in which its compression runs out, and only without one from the share of the speed. A share
 * that somebody stated for the pair comes before both. Measured matter that keeps a part of its depth
 * gives back no more than the rest, whatever else its material says.
 *
 * Of a solid the caller names its id in `solids`, so that a statement about other ones of its link does
 * not count.
 */
export function readLooseRule(
  contacts: readonly AutoMoviePhysicsLooseSimulation.IContact[],
  a: AutoMoviePhysicsLooseSimulation.IPart,
  b: AutoMoviePhysicsLooseSimulation.IPart,
  first: IAutoMovieRigMaterial | null,
  second: IAutoMovieRigMaterial | null,
  at: number,
  cache?: ILooseRuleCache,
): ILooseRule {
  function ratioOf(restitution: number): number {
    if (!cache) return readDampingRatio(restitution);
    const hit: number | undefined = cache.ratios.get(restitution);
    if (hit !== undefined) return hit;
    const computed: number = readDampingRatio(restitution);
    cache.ratios.set(restitution, computed);
    return computed;
  }
  function preparedSoftOf(stated: boolean): ILooseRuleCache.ISoft {
    if (cache) {
      const table = stated ? cache.stated : cache.unstated;
      const byFirst = table.get(first);
      const hit = byFirst?.get(second);
      if (hit !== undefined) return hit;
      const soft: ISoftness = readSoftness(first, second, stated);
      const entry: ILooseRuleCache.ISoft = {
        ...soft,
        ...(soft.layers.length > 0
          ? { preparedLayers: prepareLayers(soft.layers) }
          : soft.give !== null && soft.sides !== null
            ? { preparedSides: prepareSides(soft.sides) }
            : {}),
      };
      let row = byFirst;
      if (!row) {
        row = new Map();
        table.set(first, row);
      }
      row.set(second, entry);
      return entry;
    }
    const soft: ISoftness = readSoftness(first, second, stated);
    return {
      ...soft,
      ...(soft.layers.length > 0
        ? { preparedLayers: prepareLayers(soft.layers) }
        : soft.give !== null && soft.sides !== null
          ? { preparedSides: prepareSides(soft.sides) }
          : {}),
    };
  }
  let named: AutoMoviePhysicsLooseSimulation.IContact | undefined;
  let matchedForward: boolean = false;
  for (let i: number = contacts.length - 1; i >= 0; --i) {
    const one: AutoMoviePhysicsLooseSimulation.IContact = contacts[i]!;
    if (at < one.during.start || at >= one.during.end) continue;
    if (namesPart(one.a, a) && namesPart(one.b, b)) {
      named = one;
      matchedForward = true;
      break;
    }
    if (namesPart(one.a, b) && namesPart(one.b, a)) {
      named = one;
      matchedForward = false;
      break;
    }
  }
  /** Which side goes on as it did, seen from the order in which the statement names both. */
  const still: ILooseRule["still"] = named?.moves === undefined
    ? null
    : (named.moves === "a") === matchedForward
      ? 1
      : 0;
  const rolling: number = (first?.rolling ?? 0) + (second?.rolling ?? 0);
  const own: AutoMoviePhysicsLooseSimulation.IMeets | null = named && typeof named.response !== "string" && "type" in named.response
    ? named.response
    : null;
  if (named && !own) {
    const { statement, response, resists, breaks } = named;
    if (typeof response !== "string" && !("type" in response)) {
      const { friction, restitution, stated, compliance, pressed } = response;
      const sliding: number = readSliding(response);
      const guesses: readonly ILooseGuess[] = response.sliding !== undefined && response.sliding > friction
        ? [
            {
              field: "order",
              value: friction,
              stated: [friction, response.sliding],
            },
          ]
        : [];
      // A give that the statement does not know is still that of the materials.
      const soft: ILooseRuleCache.ISoft = pressed
        ? (() => {
            const layers: readonly ILooseLayer[] = shareLayer(pressed);
            return { give: null, layers, sides: null, preparedLayers: prepareLayers(layers) };
          })()
        : compliance === null
          ? preparedSoftOf(stated)
          : { give: compliance || null, layers: [], sides: null };
      return {
        statement,
        kind: "meets",
        friction,
        sliding,
        restitution,
        guesses,
        stated,
        ratio: ratioOf(restitution),
        ...soft,
        rolling,
        still,
        resists: 0,
        breaks: null,
      };
    }
    return {
      statement,
      kind: response === "sticks" ? "sticks" : "passes",
      friction: 0,
      sliding: 0,
      restitution: 0,
      guesses: [],
      stated: false,
      ratio: 0,
      give: null,
      layers: [],
      sides: null,
      rolling: 0,
      still: null,
      resists: response === "passes" ? (resists ?? 0) : 0,
      breaks,
    };
  }
  const stated: boolean = own?.restitution !== undefined;
  const soft: ILooseRuleCache.ISoft = preparedSoftOf(stated);
  /** Share of the speed that measured matter gives back at most. */
  const returned: number | null = stated ? null : returnOfLayers(soft.layers);
  const guesses: ILooseGuess[] = [];
  const moving: number | null | readonly [number, number] = readSlidingPair(
    first,
    second,
  );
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
      ? found[0]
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
    statement: named?.statement ?? -1,
    kind: "meets",
    friction,
    sliding: Math.min(slides ?? friction, friction),
    restitution,
    guesses,
    stated,
    ratio: ratioOf(restitution),
    ...soft,
    // The time in which a compression runs out does not know of the work that stays in it.
    ...(returned !== null && soft.sides
      ? { sides: [{ ...soft.sides[0], damping: null }, { ...soft.sides[1], damping: null }] as const }
      : {}),
    rolling,
    still,
    resists: 0,
    breaks: null,
  };
}

/** What of a rule tells how both give way. */
type ISoftness = Pick<ILooseRule, "give" | "layers" | "sides">;

/** Give each side one half of a layer that was measured for both together, because nobody tells which one gives way. */
function shareLayer(
  whole: IAutoMovieRigMaterial.IPressed,
): readonly ILooseLayer[] {
  const pressed: IAutoMovieRigMaterial.IPressed = {
    ...whole,
    greatest: whole.greatest / 2,
    rows: whole.rows.map(({ force, depth }) => ({ force, depth: depth / 2 })),
  };
  return [
    { side: 0, pressed },
    { side: 1, pressed },
  ];
}

/**
 * Read by how much both materials give way.
 *
 * Beside a measured layer an unknown side counts as firm, because the layer gives far more
 * than what nobody measured.
 *
 * @param stated Whether somebody stated what the pair loses, so that no material tells it.
 */
function readSoftness(
  first: IAutoMovieRigMaterial | null,
  second: IAutoMovieRigMaterial | null,
  stated: boolean,
): ISoftness {
  function sideOf(material: IAutoMovieRigMaterial | null): ILooseSide {
    return {
      compliance: material?.compliance ?? 0,
      most: material?.maximumCompression ?? Infinity,
      damping: stated ? null : (material?.damping ?? null),
    };
  }
  const sides: readonly [ILooseSide, ILooseSide] = [
    sideOf(first),
    sideOf(second),
  ];
  const layers: readonly ILooseLayer[] = [first?.pressed, second?.pressed].flatMap(
    (pressed, side): ILooseLayer[] => (pressed
      ? [{ side: side === 0 ? 0 : 1, pressed }]
      : []),
  );
  if (layers.length > 0)
    return { give: (first?.compliance ?? 0) + (second?.compliance ?? 0) || null, layers, sides };
  return {
    give: first?.compliance === undefined || second?.compliance === undefined
      ? null
      : first.compliance + second.compliance || null,
    layers,
    sides,
  };
}
