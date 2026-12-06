import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_VARIATION_MECHANISMS } from "./HUMAN_VARIATION_MECHANISMS";
import { varyHumanAnticipation } from "./varyHumanAnticipation";

describe("varyHumanAnticipation", async () => {
  const body = await humanFixtureBody("m-average");
  const { discipline: _discipline, ...context } = motionActionContext(body, {});
  // The proficiency at which the smoothstep of a range lies halfway.
  const half = motionActionContext.skill(0.5, "anticipation");
  const { anticipation, quietEye } = HUMAN_VARIATION_MECHANISMS;

  test("reads the default ranges at the given proficiency and records both uses", () => {
    const anticipated = varyHumanAnticipation(context, { skill: half });
    assert.ok(
      Math.abs(anticipated.posture - (anticipation.novice + anticipation.elite) / 2) <
        1e-12,
    );
    assert.ok(
      Math.abs(anticipated.gaze - (quietEye.novice + quietEye.elite) / 2) < 1e-12,
    );
    assert.deepEqual(anticipated.uses, [
      { key: anticipation.key, value: anticipated.posture, source: anticipation.source },
      { key: quietEye.key, value: anticipated.gaze, source: quietEye.source },
    ]);
  });

  test("reads a discipline's own ranges over the defaults", () => {
    const own: IAutoMovieMotionHumanVariation.IRange = {
      ...anticipation,
      key: "archery.anticipation",
      novice: 1,
      elite: 1,
    };
    const anticipated = varyHumanAnticipation(context, {
      skill: half,
      discipline: { name: "archery", ranges: [], mechanisms: { anticipation: own } },
    });
    assert.equal(anticipated.posture, 1);
    assert.equal(anticipated.uses[0]!.key, "archery.anticipation");
    assert.equal(anticipated.uses[1]!.key, quietEye.key);
  });
});
