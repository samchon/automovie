import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "./assertNear";
import { placeStrider } from "./placeStrider";
import { playActs } from "./playActs";

test("the bent legs stand level and the palms hang on opposite sides of the hips", (): void => {
  const played = playActs({ seconds: 0.1, gravity: 0, bodies: [placeStrider("body")], statements: [] });
  const { position: hips } = played.frame("body", null, 0);
  assertNear(hips.y, 0.895, "height over the ground");
  for (const side of ["left", "right"]) {
    const sign = side === "left" ? 1 : -1;
    for (const [part, z] of [["Sole", 0.03], ["Heel", -0.04], ["ToePads", 0.14]] as const) {
      const { position } = played.frame("body", side + part, 0);
      assertNear(position.x, sign * 0.09, part);
      assertNear(position.y, 0, part);
      assertNear(position.z, z, part);
    }
    const palm = played.frame("body", side + "Palm", 0).position;
    assertNear(palm.x, sign * 0.18, "palm");
    assert.ok(palm.y < hips.y);
    assertNear(palm.z, 0, "palm");
  }
});
