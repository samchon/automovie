import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

import { placedAt } from "./placedAt";

describe("placedAt", () => {
  test("prescribes an arm's shown fit at the swivel's resolution", () => {
    assert.deepEqual(placedAt({ leftArm: { swivel: 0.3, branch: 1 } }, "leftArm"), {
      swivel: 0.3,
      branch: 1,
      tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      prescribed: true,
    });
  });

  test("keeps a leg's fit near without prescribing it", () => {
    assert.deepEqual(placedAt({ rightLeg: { swivel: -0.2, branch: -1 } }, "rightLeg"), {
      swivel: -0.2,
      branch: -1,
      tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
    });
  });

  test("places no limb without a shown seed", () => {
    assert.equal(placedAt({ leftArm: null }, "leftArm"), undefined);
    assert.equal(placedAt({}, "rightArm"), undefined);
  });
});
