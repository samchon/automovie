import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { placedAt } from "./placedAt";

test("placedAt", async (t) => {
  await t.test("prescribes an arm's shown fit at the swivel's resolution", () => {
    assert.deepEqual(placedAt({ leftArm: { swivel: 0.3, branch: 1 } }, "leftArm"), {
      swivel: 0.3,
      branch: 1,
      tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      prescribed: true,
    });
  });

  await t.test("keeps a leg's fit near without prescribing it", () => {
    assert.deepEqual(placedAt({ rightLeg: { swivel: -0.2, branch: -1 } }, "rightLeg"), {
      swivel: -0.2,
      branch: -1,
      tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
    });
  });

  await t.test("places no limb without a shown seed", () => {
    assert.equal(placedAt({ leftArm: null }, "leftArm"), undefined);
    assert.equal(placedAt({}, "rightArm"), undefined);
  });
});
