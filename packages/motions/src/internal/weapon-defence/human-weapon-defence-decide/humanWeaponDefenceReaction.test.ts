import { AutoMovieEngineRandom } from "@automovie/engine";
import type { IAutoMovieMotionHumanSkill, IAutoMovieRandom } from "@automovie/interface";

import { humanWeaponDefenceReaction } from "./humanWeaponDefenceReaction";
import { humanWeaponDefenceReactions } from "./humanWeaponDefenceReactions";

import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

const SKILL: IAutoMovieMotionHumanSkill = motionActionContext.skill(2 / 3, "defence");

/** A stream answering every draw with `float(index)`. */
function stream(float: (index: number) => number): IAutoMovieRandom {
  return { ...AutoMovieEngineRandom.createRandom("0000000000000000"), float };
}

test("keeps every seeded reaction inside the skill's reaction bounds", () => {
  const [low, high] = humanWeaponDefenceReactions(SKILL);
  const random: IAutoMovieRandom = AutoMovieEngineRandom.createRandom("defence-reactions");
  for (let index: number = 0; index < 300; index += 3) {
    const reaction: number = humanWeaponDefenceReaction(SKILL, random, index);
    assert.ok(low <= reaction && reaction <= high, `draw ${index}`);
  }
});

test("clamps a draw's far tails onto the bounds", () => {
  const [low, high] = humanWeaponDefenceReactions(SKILL);
  // A near-certain exponential draw runs past the upper bound.
  assert.equal(humanWeaponDefenceReaction(SKILL, stream((index) => (index === 2 ? 1 - 1e-12 : 0.5)), 0), high);
  // The normal's far low tail with no exponential delay falls below the lower bound.
  assert.equal(humanWeaponDefenceReaction(SKILL, stream((index) => (index === 0 ? 1e-12 : index === 1 ? 0.5 : 0)), 0), low);
});
