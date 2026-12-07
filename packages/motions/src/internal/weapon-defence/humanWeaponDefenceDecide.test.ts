import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanSkill,
} from "@automovie/interface";

import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanWeaponDefenceAnticipation } from "./human-weapon-defence-decide/humanWeaponDefenceAnticipation";
import { humanWeaponDefenceReactions } from "./human-weapon-defence-decide/humanWeaponDefenceReactions";
import { humanWeaponDefenceClassify } from "./humanWeaponDefenceClassify";
import { humanWeaponDefenceDecide } from "./humanWeaponDefenceDecide";

const SKILL: IAutoMovieMotionHumanSkill = motionActionContext.skill(0.5, "defence");

const BASE: IAutoMovieMotionHumanDefenceOutcome.IInput = {
  launch: 1,
  hit: 1.6,
  telegraph: 0.5,
  movement: 0.2,
  skill: SKILL,
};

describe("humanWeaponDefenceDecide", () => {
  test("refuses non-positive delivery, non-positive movement, out-of-range telegraph, and stretch bands excluding 1", () => {
    const rng = AutoMovieEngineRandom.createRandom("defence-refuse");
    const cases: readonly [IAutoMovieMotionHumanDefenceOutcome.IInput, string][] = [
      [{ ...BASE, hit: 1 }, "attack.hit"],
      [{ ...BASE, movement: 0 }, "movement"],
      [{ ...BASE, telegraph: 1.2 }, "attack.telegraph"],
      [{ ...BASE, stretch: [1.1, 1.5] }, "attack.stretch"],
      [{ ...BASE, stretch: [0.5, 0.9] }, "attack.stretch"],
    ];
    for (const [input, axis] of cases) {
      assert.throws(
        () => humanWeaponDefenceDecide(input, rng),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === axis,
      );
    }
  });

  test("unforced decision satisfies start = launch + reaction - lead * telegraph and classifies margin", () => {
    const decision = humanWeaponDefenceDecide(BASE, AutoMovieEngineRandom.createRandom("unforced-1"));
    assert.equal(decision.stretch, 1);
    assert.equal(decision.hit, BASE.hit);
    assert.ok(
      Math.abs(decision.start - (BASE.launch + decision.reaction - decision.lead * BASE.telegraph)) < 1e-12,
    );
    assert.ok(Math.abs(decision.margin - (BASE.hit - (decision.start + BASE.movement))) < 1e-12);
    assert.equal(decision.outcome, humanWeaponDefenceClassify(decision.margin, BASE.movement));
  });

  test("forced outcome keeps reaction and anticipation inside plausible skill bands and stretches attack when needed", () => {
    const [rLow, rHigh] = humanWeaponDefenceReactions(SKILL);
    const [aLow, aHigh] = humanWeaponDefenceAnticipation(SKILL);
    const stretched = humanWeaponDefenceDecide(
      { ...BASE, hit: 1.32, movement: 0.25, stretch: [0.7, 2.0] },
      AutoMovieEngineRandom.createRandom("forced-in-time"),
      "inTime",
    );
    assert.equal(stretched.outcome, "inTime");
    assert.ok(stretched.margin >= 0);
    assert.ok(stretched.stretch >= 1 && stretched.stretch <= 2);
    assert.ok(stretched.reaction >= rLow - 1e-12 && stretched.reaction <= rHigh + 1e-12);
    assert.ok(stretched.lead >= aLow - 1e-12 && stretched.lead <= aHigh + 1e-12);
    assert.ok(Math.abs(stretched.hit - (BASE.launch + 0.32 * stretched.stretch)) < 1e-12);
  });

  test("refuses an unreachable forced outcome with the reachable alternatives", () => {
    assert.throws(
      () =>
        humanWeaponDefenceDecide(
          { ...BASE, hit: 1.05, movement: 0.3, stretch: [1, 1] },
          AutoMovieEngineRandom.createRandom("unreachable"),
          "inTime",
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "outcome" &&
        error.value === "inTime" &&
        error.feasible?.kind === "alternatives" &&
        error.feasible.values.includes("fail"),
    );
  });
});
