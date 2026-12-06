import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanTracePolyline,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { traceLength } from "./traceLength";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

describe("traceLength", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: IDENTITY },
  };
  const path: IAutoMovieMotionHumanTracePolyline = {
    type: "polyline",
    points: [
      { x: -0.2, y: 0, z: 0 },
      { x: 0.2, y: 0, z: 0 },
    ],
  };

  test("refuses zero or negative tracing speed on the speed axis", () => {
    for (const speed of [0, -0.5]) {
      assert.throws(
        () => traceLength(context, { path, frame, speed }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "speed" &&
          error.value === speed,
      );
    }
  });

  test("equals path length divided by slow speed and floors at the time-optimal rate-limited bound for fast speed", () => {
    // Length is 0.4 m; at 0.1 m/s -> 4.0 s (well above hand rate limit).
    const slow: number = traceLength(context, { path, frame, speed: 0.1 });
    assert.ok(Math.abs(slow - 4) < 1e-12);

    // At 100 m/s, length / speed = 0.004 s, so time-optimal bound strictly dominates.
    const fast: number = traceLength(context, { path, frame, speed: 100 });
    assert.ok(fast > 0.004 && fast < slow);
    // Raising speed further cannot shorten below the time-optimal floor.
    assert.equal(traceLength(context, { path, frame, speed: 1000 }), fast);
  });
});
