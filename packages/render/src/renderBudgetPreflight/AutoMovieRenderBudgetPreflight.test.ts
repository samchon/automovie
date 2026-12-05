import type {
  IAutoMovieRenderBudget,
  IAutoMovieRenderBudgetAssessment,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderBudgetPreflight } from "../index";

describe("AutoMovieRenderBudgetPreflight", (): void => {
  test("the render budget preflight gathers per-shot assessments into evidence and a refusal", (): void => {
    function assessment(
      shot: string,
      status: IAutoMovieRenderBudgetAssessment["status"],
    ): IAutoMovieRenderBudgetAssessment {
      return {
        shot,
        status,
        reason: null,
        report: null,
        inventory: null,
        mask: null,
        target: null,
      };
    }
    function evidence(...assessments: IAutoMovieRenderBudgetAssessment[]) {
      return AutoMovieRenderBudgetPreflight.budgetEvidence({
        tier: "final",
        budgets: undefined,
        assessments,
      });
    }
    const mixed = evidence(
      assessment("b", "within"),
      assessment("a", "incomplete"),
    );
    assert.deepEqual(
      [
        mixed.shots.map((shot): string => shot.shot),
        mixed.status,
        mixed.budgeted,
        mixed.declaredTiers,
      ],
      [["a", "b"], "incomplete", false, []],
      "sorted and worst",
    );
    assert.deepEqual(evidence().status, "not-run", "empty");
    assert.deepEqual(
      evidence(assessment("a", "not-run"), assessment("b", "over")).status,
      "over",
      "over is worst",
    );
    assert.deepEqual(
      evidence(assessment("a", "within")).digest,
      evidence(assessment("a", "within")).digest,
      "stable digest",
    );
    assert.equal(
      evidence(assessment("a", "within")).digest !==
        evidence(assessment("a", "over")).digest,
      true,
      "digest follows status",
    );

    assert.deepEqual(
      AutoMovieRenderBudgetPreflight.budgetRefusal(
        evidence(assessment("a", "within")),
      ),
      null,
      "nothing over",
    );
    const refusal: string | null = AutoMovieRenderBudgetPreflight.budgetRefusal(
      evidence(assessment("a", "within"), assessment("b", "over")),
    );
    assert.deepEqual(
      refusal,
      'Render tier "final" is over budget in 1 shot(s): b: the assessment recorded no over-limit finding to recover from',
      "over",
    );

    assert.deepEqual(
      AutoMovieRenderBudgetPreflight.targetRendererOfGraphics(null),
      null,
      "no graphics",
    );
    assert.deepEqual(
      AutoMovieRenderBudgetPreflight.targetRendererOfGraphics({
        api: "webgl2",
        vendor: " ",
        renderer: "",
      }),
      { api: "webgl2", vendor: "unknown", device: "unknown" },
      "blank fields",
    );
  });

  test("AutoMovieRenderBudgetPreflight.selectBudget picks the budget declared for a tier", (): void => {
    const review: IAutoMovieRenderBudget = {
      version: 1,
      tier: "review",
      limits: {},
    };
    const delivery: IAutoMovieRenderBudget = {
      version: 1,
      tier: "delivery",
      limits: {},
    };
    assert.deepEqual(
      AutoMovieRenderBudgetPreflight.selectBudget([review, delivery], "delivery"),
      delivery,
      "the declared tier",
    );
    assert.deepEqual(
      [
        AutoMovieRenderBudgetPreflight.selectBudget([review], "delivery"),
        AutoMovieRenderBudgetPreflight.selectBudget(undefined, "review"),
      ],
      [null, null],
      "no budget",
    );
  });
});
