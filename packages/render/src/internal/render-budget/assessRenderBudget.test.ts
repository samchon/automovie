import type {
  IAutoMovieAssessRenderBudgetProps,
  IAutoMovieRenderBudgetAssessment,
  IAutoMovieRenderTargetSettings,
} from "@automovie/interface";

import { createCompiledShotSourceFixture } from "../../../../../tooling/test-runner/src/support/render/createCompiledShotSourceFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assessRenderBudget } from "./assessRenderBudget";

const SETTINGS: IAutoMovieRenderTargetSettings = {
  width: 640,
  height: 360,
  pixelRatio: 1,
  shadows: false,
  shadowType: "none",
  toneMapping: "neutral",
  exposure: 1,
};

function props(extra: Partial<IAutoMovieAssessRenderBudgetProps> = {}): IAutoMovieAssessRenderBudgetProps {
  return {
    compiled: createCompiledShotSourceFixture(),
    shot: "shot:fixture",
    budget: { version: 1, tier: "final", limits: { drawCalls: 0, lights: 0 } },
    renderer: { api: "webgl2", vendor: "fixture", device: "fixture" },
    settings: SETTINGS,
    assets: [],
    ...extra,
  };
}

describe("assessRenderBudget", (): void => {
  test("answers not-run with nothing measured when the host reported no graphics identity", (): void => {
    const assessment: IAutoMovieRenderBudgetAssessment = assessRenderBudget(props({ renderer: null }));
    assert.deepEqual(
      [assessment.shot, assessment.status, assessment.report, assessment.inventory, assessment.mask, assessment.target],
      ["shot:fixture", "not-run", null, null, null, null],
    );
    assert.match(assessment.reason ?? "", /no graphics identity/);
  });

  test("measures the shot, seals the target it was measured for and carries the report's verdict", (): void => {
    const assessment: IAutoMovieRenderBudgetAssessment = assessRenderBudget(props());
    assert.ok(assessment.report !== null && assessment.target !== null && assessment.inventory !== null);
    assert.equal(assessment.reason, null);
    assert.equal(assessment.status, assessment.report.status);
    // An empty scene draws nothing, so it is within a zero draw-call limit.
    assert.equal(assessment.status, "within");
    assert.equal(assessment.report.target, assessment.target);
    assert.equal(assessment.report.tier, "final");
    assert.deepEqual(assessment.target.renderer, { api: "webgl2", vendor: "fixture", device: "fixture" });
    assert.equal(assessment.target.settings.width, 640);
    assert.equal(typeof assessment.target.textureDigest, "string");
    assert.equal(assessment.inventory.totals.drawCalls, 0);
  });

  test("seals the same target and report for the same inputs", (): void => {
    const first: IAutoMovieRenderBudgetAssessment = assessRenderBudget(props());
    const second: IAutoMovieRenderBudgetAssessment = assessRenderBudget(props());
    assert.equal(first.target?.digest, second.target?.digest);
    assert.equal(first.report?.digest, second.report?.digest);
    const resized: IAutoMovieRenderBudgetAssessment = assessRenderBudget(props({ settings: { ...SETTINGS, width: 1280 } }));
    assert.notEqual(resized.target?.digest, first.target?.digest);
  });

  test("names the shot and keeps the engine's error as the cause when measurement fails", (): void => {
    assert.throws(
      () => assessRenderBudget(props({ shot: "s:bad", settings: { ...SETTINGS, width: 0 } })),
      (error: unknown): boolean => {
        assert.ok(error instanceof Error);
        assert.match(error.message, /^render budget preflight could not measure shot "s:bad": /);
        assert.ok(error.cause instanceof Error);
        assert.ok(error.message.endsWith(String(error.cause)));
        return true;
      },
    );
  });
});
