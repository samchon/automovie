import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { resolve as resolveHumanSkill } from "../striking-timing/human-skill/resolve";
import { prepareHumanTrunkLedInfluence } from "./prepareHumanTrunkLedInfluence";

describe("prepareHumanTrunkLedInfluence", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const skilled = (level: "novice" | "elite"): IAutoMovieMotionHumanActionContext => ({
    ...motionActionContext(body, {}),
    skill: resolveHumanSkill({ type: "level", level }, "unit"),
  });
  // A lean whose influence opens at the approach, 0.8 s, and reaches full
  // weight 0.2 s later.
  const influence: IAutoMovieMotionInfluence = { start: 0.8, rise: 0.2, end: 2, fall: 0.2, peak: 1 };
  const phases = { time: (instant: string): number => ({ approach: 0.8, early: 0.01 })[instant]! };

  test("opens by the performer's anticipatory lead and still reaches full weight where it did", () => {
    const opened = (level: "novice" | "elite") => {
      const context = skilled(level);
      const led = prepareHumanTrunkLedInfluence(context, { phases, prepares: "approach" }, influence);
      return { led, lead: AutoMovieMotionHumanVariation.anticipation(context, {}) };
    };
    const novice = opened("novice");
    const elite = opened("elite");
    for (const { led, lead } of [novice, elite]) {
      assert.ok(nclose(led.influence.start, 0.8 - lead.posture, 1e-12));
      assert.ok(nclose(led.influence.start + led.influence.rise, 1, 1e-12));
      assert.deepEqual(led.variations, lead.uses.slice(0, 1));
    }
    assert.ok(elite.led.influence.start < novice.led.influence.start);
  });

  test("never opens before the act's start nor after its own opening", () => {
    const early = prepareHumanTrunkLedInfluence(skilled("elite"), { phases, prepares: "early" }, influence);
    assert.equal(early.influence.start, 0);
    const late = prepareHumanTrunkLedInfluence(
      skilled("elite"),
      { phases: { time: (): number => 5 }, prepares: "later" },
      influence,
    );
    assert.equal(late.influence.start, influence.start);
  });

  test("returns the influence as given without reading the skill when it prepares nothing", () => {
    const context: IAutoMovieMotionHumanActionContext = skilled("novice");
    let reads: number = 0;
    const watched = new Proxy(context, {
      get(target, key, receiver) {
        if (key === "skill") ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const plain = prepareHumanTrunkLedInfluence(watched, { phases }, influence);
    assert.equal(plain.influence, influence);
    assert.deepEqual([plain.variations, reads], [[], 0]);
  });
});
