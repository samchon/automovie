import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { readStrikingLegBend } from "./readStrikingLegBend";

describe("readStrikingLegBend", () => {
  const body = { measure: { shank: 0.4 } };

  test("places the knee hint one shank above and half a shank forward of the ankle in the foot's heading", () => {
    const ankle = { x: 0.2, y: 0.08, z: -0.3 };
    const straight = readStrikingLegBend(body, {
      ankle,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.ok(Math.abs(straight.x - 0.2) < 1e-12);
    assert.ok(Math.abs(straight.y - 0.48) < 1e-12);
    assert.ok(Math.abs(straight.z - -0.1) < 1e-12);

    // Turning the foot +90 deg about +Y points its forward (+Z) along world +X.
    const turned = readStrikingLegBend(body, {
      ankle,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    });
    assert.ok(Math.abs(turned.x - 0.4) < 1e-12);
    assert.ok(Math.abs(turned.y - 0.48) < 1e-12);
    assert.ok(Math.abs(turned.z - -0.3) < 1e-12);
  });
});
