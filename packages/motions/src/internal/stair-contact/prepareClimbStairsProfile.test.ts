import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanClimbStairsFlight } from "@automovie/interface";

import { prepareClimbStairsProfile } from "./prepareClimbStairsProfile";

describe("prepareClimbStairsProfile", () => {
  const flight: IAutoMovieMotionHumanClimbStairsFlight.IFlight = {
    frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
    first: 0.5,
    count: 2,
    riser: 0.2,
    tread: 0.3,
    direction: "up",
  };

  test("adds clearance within `near` of every nosing and matches bare tread height away from nosings", () => {
    // Nosings at z = 0.5 (step 0 -> 0.2) and z = 0.8 (step 0.2 -> 0.4).
    const profile = prepareClimbStairsProfile(flight, 0.05, 0.03);
    // Far before first nosing: bare floor height 0.
    assert.ok(Math.abs(profile(0.2) - 0) < 1e-12);
    // Within 0.05 of z = 0.5: max(0, 0.2) + 0.03 = 0.23.
    assert.ok(Math.abs(profile(0.46) - 0.23) < 1e-12);
    assert.ok(Math.abs(profile(0.54) - 0.23) < 1e-12);
    // Middle of first tread (z = 0.65, >0.05 from both 0.5 and 0.8): bare tread 0.2.
    assert.ok(Math.abs(profile(0.65) - 0.2) < 1e-12);
    // Near second nosing z = 0.8: max(0.2, 0.4) + 0.03 = 0.43.
    assert.ok(Math.abs(profile(0.8) - 0.43) < 1e-12);
    // Far past top landing: bare landing 0.4.
    assert.ok(Math.abs(profile(1.2) - 0.4) < 1e-12);
  });
});
