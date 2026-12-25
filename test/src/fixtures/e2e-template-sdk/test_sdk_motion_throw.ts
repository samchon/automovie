import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { sdkFrames } from "./internal/sdkFrames";
import { sdkPlay } from "./internal/sdkPlay";
import { sdkStage } from "./internal/sdkStage";

/** A ball that is thrown at the first moment flies on the parabola of its speed. */
export function test_sdk_motion_throw(): void {
  const seconds: number = 0.8;
  const linear: IAutoMovieVector3 = { x: 0, y: 4, z: 3 };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const stage: IAutoMovieStaging = sdkStage(compiler, {
      id: "sdk-throw", end: sdkFrames.moment("start", seconds),
      things: [{
        model: AutoMovieArchetypeBall.create({ id: "ball", kind: "basketball" }, 1),
        at: { x: 0, y: 1, z: 0 },
      }],
      statements: [],
    });
    const staging: IAutoMovieStaging = {
      ...stage,
      bodies: stage.bodies.map((body) => body.id !== "ball" || body.start === undefined
        ? body
        : { ...body, start: { ...body.start, velocity: { linear } } }),
    };
    const played: sdkPlay.IPlayed = sdkPlay("a thrown ball", compiler, staging);
    const from: IAutoMovieVector3 = played.place("ball", null, 0).position;
    for (const second of [seconds / 2, seconds]) {
      const { x, y, z } = played.place("ball", null, second).position;
      const miss: number = Math.hypot(
        x - from.x - linear.x * second,
        y - from.y - linear.y * second - (staging.gravity.y * second ** 2) / 2,
        z - from.z - linear.z * second,
      );
      // The place at the start and the one here may each miss by the tolerance of the staging.
      assert.ok(miss <= 2 * staging.tolerance.distance, `The ball is ${miss} m beside its way at ${second} s`);
    }
  } finally {
    compiler.close();
  }
}
