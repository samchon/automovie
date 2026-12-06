import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nearPrepared } from "./nearPrepared";

test("prescribes an arm's shown seed and continues a leg's, at the swivel resolution", () => {
  const near = nearPrepared({
    leftArm: { swivel: 30, branch: 1 },
    rightLeg: { swivel: -10, branch: 0, twist: 4 },
  });
  assert.deepEqual(near, {
    leftArm: { swivel: 30, branch: 1, tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION, prescribed: true },
    rightLeg: { swivel: -10, branch: 0, twist: 4, tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION },
  });
});

test("skips a limb without a shown seed", () => {
  assert.deepEqual(nearPrepared({ rightArm: null, leftLeg: undefined }), {});
});
