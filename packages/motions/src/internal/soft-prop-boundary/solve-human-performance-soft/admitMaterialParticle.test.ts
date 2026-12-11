import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { admitMaterialParticle } from "./admitMaterialParticle";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

describe("admitMaterialParticle", () => {
  test("admits a free particle between the fixed ends", () => {
    // Ten particles with two fixed at each end leave 2..7 free.
    for (const particle of [2, 5, 7]) admitMaterialParticle(particle, 10, 2, new Set([4]));
  });

  test("refuses a fixed end, a reserved particle and a fractional index", () => {
    for (const particle of [1, 8, 4, 2.5])
      assert.throws(
        () => admitMaterialParticle(particle, 10, 2, new Set([4])),
        (error: unknown): boolean =>
          isHumanMotionAbort(error) && error.axis === "particle" && error.value === particle,
        `particle ${particle}`,
      );
  });
});
