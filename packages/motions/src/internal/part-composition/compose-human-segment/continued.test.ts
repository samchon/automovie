import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { continued } from "./continued";

describe("continued", () => {
  test("continues every seeded limb to the tolerance", () => {
    assert.deepEqual(
      continued(
        {
          leftArm: { swivel: 0.4, branch: 1 },
          rightLeg: { swivel: -0.1, branch: -1 },
        },
        0.05,
      ),
      {
        leftArm: { swivel: 0.4, branch: 1, tolerance: 0.05 },
        rightLeg: { swivel: -0.1, branch: -1, tolerance: 0.05 },
      },
    );
  });

  test("continues no limb whose fit has no seed", () => {
    assert.deepEqual(continued({ leftArm: null }, 0.05), {});
    assert.deepEqual(continued(undefined, 0.05), {});
  });
});
