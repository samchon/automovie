import type { IAutoMovieRenderBudget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectRenderBudget } from "./selectRenderBudget";

const PREVIEW: IAutoMovieRenderBudget = { version: 1, tier: "preview", limits: { drawCalls: 10 } };
const DUPLICATE: IAutoMovieRenderBudget = { version: 1, tier: "preview", limits: { drawCalls: 20 } };
const FINAL: IAutoMovieRenderBudget = { version: 1, tier: "final", limits: {} };

describe("selectRenderBudget", (): void => {
  test("selects the first budget declared for the tier", (): void => {
    assert.equal(selectRenderBudget([FINAL, PREVIEW, DUPLICATE], "preview"), PREVIEW);
    assert.equal(selectRenderBudget([FINAL, PREVIEW], "final"), FINAL);
  });

  test("returns null for an undeclared tier or no declarations", (): void => {
    assert.equal(selectRenderBudget([FINAL], "preview"), null);
    assert.equal(selectRenderBudget([], "preview"), null);
    assert.equal(selectRenderBudget(undefined, "preview"), null);
  });
});
