import assert from "node:assert/strict";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/** A prepared straight path and one bend shared by the vehicle admission suites. */
export namespace VehicleAdmissionFixture {
  /** A 10 m straight plan over 5 s that fails the test when it is sampled. */
  export const straight: IAutoMovieMotionTrajectory.IPlan = {
    kind: "plan",
    trajectory: {
      kind: "timed",
      samples: [{ time: 0, x: 0, z: 0 }, { time: 5, x: 0, z: 10 }],
    },
    length: 10,
    end: 5,
    peak: 2,
    knots: [0, 5],
    bends: [],
    steps: [],
    easements: [],
    instants: [],
    legSpans: [],
    profile: null,
    when: () => assert.fail("admission should use the prepared path limits"),
    at: () => assert.fail("admission should use the prepared path limits"),
  };

  /** A 2 m bend authored on the second sample. */
  export const bend: IAutoMovieMotionTrajectory.IBend = {
    radiusField: "samples[1]",
    speedField: "samples[1]",
    radius: 2,
    speed: 2,
    time: 1,
  };
}
