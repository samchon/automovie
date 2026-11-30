import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieRandom,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanWeapon } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanWeapon";
import { HumanWeaponDefence } from "../../../../../packages/motions/src/compose/internal/HumanWeaponDefence";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** A skill at one proficiency on every axis. */
function at(x: number): IAutoMovieMotionHumanSkill {
  return {
    p: x,
    seed: "weapon-defend",
    axes: {
      timing: x,
      path: x,
      balance: x,
      guard: x,
      power: x,
      speed: x,
      recovery: x,
      reaction: x,
      anticipation: x,
      sequencing: x,
    },
  };
}

/** A random stream reading its floats from a table, by index. */
function table(floats: readonly number[]): IAutoMovieRandom {
  const random: IAutoMovieRandom = {
    seed: "table",
    block: (): [number, number, number, number] => [0, 0, 0, 0],
    uint32: (): number => 0,
    float: (index: number): number => floats[index] ?? 0.5,
    stream: (): IAutoMovieRandom => random,
  };
  return random;
}

/** A 0.4 s attack telegraphed half way, met by a 0.2 s defence. */
const DEFEND: IAutoMovieMotionHumanWeapon.IDefend = {
  attack: { launch: 0, hit: 0.4, telegraph: 0.5, stretch: [0.5, 2] },
  movement: 0.2,
};

/**
 * The weapon owner decides a defence from the two performers' timing: in time
 * with a margin to spare, late within half the defence's movement, failed
 * beyond; unforced it is whatever the defender's draws give; forced, the start
 * is drawn strictly inside both the outcome's band and the defender's
 * plausible band, stretching the attack toward it, and an outcome no allowed
 * stretch makes plausible is refused.
 *
 * Scenarios:
 *
 * 1. Margins of 0.1, -0.05 and -0.15 s on a 0.2 s defence are in time, late and
 *    failed; the bands split at 0 and -0.1 s.
 * 2. A novice's reaction law is 0.335, 0.06 and 0.04 s, banded at `mu - 2.326
 *    sigma` and `mu + 2.326 sigma + tau ln 100`; its anticipation lead is 0 to
 *    0.03 s; a reaction drawn far past the band is held at its top.
 * 3. Unforced, `defend`'s margin is the hit less the start and the movement,
 *    classified, at no stretch; the same context decides the same twice.
 * 4. Forced to each outcome, the decision is that outcome, its reaction and lead
 *    inside the defender's bands.
 * 5. Forced in time against an attack that lands at once and may not stretch,
 *    it is refused on `outcome` with the outcomes it can reach; a contact not
 *    after the launch is refused on `attack.hit`, a movement of 0 on
 *    `movement`, a telegraph of 2 on `attack.telegraph`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the margins, the bands, the reaction law's values and each refusal's axis.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the owner's defend on a performer's context for unforced and forced outcomes and reads the decision or refusal; reads the law's bands on fixed skills.
 * @evidence contracts/development/testing.md#independent-expectations The band edges are 0 and minus half the movement; the reaction band is the ex-Gaussian's normal quantiles and the exponential's 99 % point, computed here by hand.
 */
export async function test_motions_authoring_weapon_defend(): Promise<void> {
  // 1. The margins and bands.
  TestValidator.equals(
    "classified",
    [
      HumanWeaponDefence.classify(0.1, 0.2),
      HumanWeaponDefence.classify(-0.05, 0.2),
      HumanWeaponDefence.classify(-0.15, 0.2),
    ],
    ["inTime", "late", "fail"],
  );
  TestValidator.equals(
    "the bands",
    [
      HumanWeaponDefence.band("inTime", 0.2),
      HumanWeaponDefence.band("late", 0.2),
      HumanWeaponDefence.band("fail", 0.2),
    ],
    [
      [0, Infinity],
      [-0.1, 0],
      [-Infinity, -0.1],
    ],
  );

  // 2. The reaction law.
  const novice: IAutoMovieMotionHumanSkill = at(0);
  TestValidator.equals("the novice's reaction law", HumanWeaponDefence.law(novice), {
    mu: 0.335,
    sigma: 0.06,
    tau: 0.04,
  });
  const [low, high] = HumanWeaponDefence.reactions(novice);
  TestValidator.predicate(
    "the novice's reaction band and lead",
    nclose(low, 0.335 - 2.326 * 0.06, 1e-12) &&
      nclose(high, 0.335 + 2.326 * 0.06 + 0.04 * Math.log(100), 1e-12) &&
      JSON.stringify(HumanWeaponDefence.anticipation(novice)) ===
        JSON.stringify([0, 0.03]) &&
      nclose(
        HumanWeaponDefence.reaction(novice, table([0.5, 0.5, 1 - 1e-12]), 0),
        high,
        1e-12,
      ),
  );

  // 3. Unforced, on a performer's context.
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const free: IAutoMovieMotionHumanDefenceOutcome.IDecision =
    AutoMovieMotionHumanWeapon.defend(context, DEFEND);
  TestValidator.predicate(
    "unforced",
    nclose(free.margin, 0.4 - (free.start + 0.2), 1e-12) &&
      free.outcome === HumanWeaponDefence.classify(free.margin, 0.2) &&
      free.stretch === 1 &&
      JSON.stringify(AutoMovieMotionHumanWeapon.defend(context, DEFEND)) ===
        JSON.stringify(free),
  );

  // 4. Forced.
  const [rLow, rHigh] = HumanWeaponDefence.reactions(context.skill);
  const [aLow, aHigh] = HumanWeaponDefence.anticipation(context.skill);
  for (const outcome of ["inTime", "late", "fail"] as const) {
    const forced: IAutoMovieMotionHumanDefenceOutcome.IDecision =
      AutoMovieMotionHumanWeapon.defend(context, { ...DEFEND, forced: outcome });
    TestValidator.predicate(
      `forced ${outcome}`,
      forced.outcome === outcome &&
        forced.reaction >= rLow - 1e-12 &&
        forced.reaction <= rHigh + 1e-12 &&
        forced.lead >= aLow - 1e-12 &&
        forced.lead <= aHigh + 1e-12,
    );
  }

  // 5. Refusals.
  const implausible: IAutoMovieMotionHumanRefusal | null = refusal(() =>
    AutoMovieMotionHumanWeapon.defend(context, {
      attack: { launch: 0, hit: 0.01, telegraph: 0.5, stretch: [1, 1] },
      movement: 0.2,
      forced: "inTime",
    }),
  );
  TestValidator.predicate(
    "an implausible forced outcome is refused with the reachable ones",
    implausible !== null &&
      implausible.kind === "parameter" &&
      implausible.axis === "outcome" &&
      implausible.feasible?.kind === "alternatives",
  );
  const cases: readonly [string, IAutoMovieMotionHumanWeapon.IDefend][] = [
    ["attack.hit", { ...DEFEND, attack: { ...DEFEND.attack, hit: 0 } }],
    ["movement", { ...DEFEND, movement: 0 }],
    [
      "attack.telegraph",
      { ...DEFEND, attack: { ...DEFEND.attack, telegraph: 2 } },
    ],
  ];
  for (const [axis, props] of cases) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      AutoMovieMotionHumanWeapon.defend(context, props),
    );
    TestValidator.predicate(
      `a defence is refused on ${axis}`,
      found !== null && found.kind === "parameter" && found.axis === axis,
    );
  }
}

/*
 * The refusal a call throws, or null when it returns.
 */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}
