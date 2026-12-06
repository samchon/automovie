import { AutoMovieEngineRandom } from "@automovie/engine";

import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_VARIATION_DRAW_NORMAL } from "./HUMAN_VARIATION_DRAW_NORMAL";
import { HUMAN_VARIATION_MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { prepareHumanReactionDraw } from "./prepareHumanReactionDraw";
import { prepareHumanReactionSeconds } from "./prepareHumanReactionSeconds";

describe("prepareHumanReactionDraw", () => {
  const skill = motionActionContext.skill(0.4, "reaction");
  const range = { ...HUMAN_VARIATION_MECHANISMS.anticipation, scatter: [0.3, 0.1] as const };

  test("reads the reaction seconds at the stream's first normal", () => {
    const seed: string = AutoMovieEngineRandom.deriveSeed("take", "reaction");
    const z: number = HUMAN_VARIATION_DRAW_NORMAL({
      random: AutoMovieEngineRandom.createRandom(seed),
      index: 0,
    })[0]!;
    assert.equal(
      prepareHumanReactionDraw(skill, range)(AutoMovieEngineRandom.createRandom(seed)),
      prepareHumanReactionSeconds(skill, range)(z),
    );
  });

  test("draws a positive duration from every stream", () => {
    const draw = prepareHumanReactionDraw(skill, range);
    for (const id of ["a", "b", "c"])
      assert.ok(
        draw(AutoMovieEngineRandom.createRandom(AutoMovieEngineRandom.deriveSeed("take", id))) > 0,
      );
  });
});
