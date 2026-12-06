import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { continued } from "./continued";

test("continued", async (t) => {
  await t.test("continues every seeded limb to the tolerance", () => {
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

  await t.test("continues no limb whose fit has no seed", () => {
    assert.deepEqual(continued({ leftArm: null }, 0.05), {});
    assert.deepEqual(continued(undefined, 0.05), {});
  });
});
