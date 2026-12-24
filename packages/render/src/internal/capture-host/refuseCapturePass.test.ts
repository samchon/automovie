import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import { parseCapturePlanRequest } from "./parseCapturePlanRequest";
import { refuseCapturePass } from "./refuseCapturePass";

describe("refuseCapturePass", (): void => {
  function refuse(query: string): ReturnType<typeof refuseCapturePass> {
    return refuseCapturePass(
      parseCapturePlanRequest(new URLSearchParams(query)),
      { name: "boiler" },
      [
        ...describeRenderPasses(),
        {
          id: "heat",
          label: "Heat",
          description: "Temperature of each part.",
          colors: false,
          parameters: [{ type: "number", id: "limit", label: "White at", unit: "K", minimum: 0, default: 300 }],
        },
      ],
    );
  }

  test("admits every pass the subject has with settings it takes", (): void => {
    assert.equal(refuse("passes=beauty,depth,heat&heat=900"), null);
  });

  test("names the pass the subject lacks and those it has", (): void => {
    const refused: ReturnType<typeof refuseCapturePass> = refuse("passes=beauty,sepia");
    assert.equal(refused?.errors[0]?.path, "request.passes[1]");
    assert.match(refused?.errors[0]?.reason ?? "", /boiler has no pass "sepia"; it offers beauty, .*, heat$/u);
  });

  test("names the setting a pass does not take", (): void => {
    const refused: ReturnType<typeof refuseCapturePass> = refuse("shade=heat&heat=cold");
    assert.equal(refused?.errors[0]?.path, "request.inspection.settings.heat");
    assert.match(refused?.errors[0]?.reason ?? "", /heat limit "cold" is not a number in K/u);
  });
});
