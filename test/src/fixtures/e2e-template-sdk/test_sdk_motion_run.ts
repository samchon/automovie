import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkAssertTake } from "./internal/sdkAssertTake";
import { sdkBody } from "./internal/sdkBody";

/** Play the installed stand and walk declarations without a scene or a film. */
export function test_sdk_motion_run(): void {
  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_motion_run.ts", line: 19, column: 1,
  };
  const input = (
    actions: readonly IAutoMovieMotionPerformance.IAction[],
  ): IAutoMovieMotionPerformance => ({
    type: "performance",
    id: "sdk-run",
    location,
    performers: [{
      id: "a",
      location,
      seed: "sdk-run",
      source: {
        type: "spawn",
        subject: sdkBody("a-body"),
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions,
    }],
  });
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const started: number = performance.now();
    const played: ReturnType<typeof compiler.motion.author.prepare> =
      compiler.motion.author.prepare(input(AutoMovieMotionHumanChain.subject("a")
        .play({ id: "wait", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }) })
        .play({ id: "cross", location, ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }) })
        .play({ id: "arrive", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.5 }) })
        .actions), { shapes: ["a"], keypoints: ["a"], mass: ["a"] });
    const prepared: number = performance.now() - started;
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const take: IAutoMoviePerformanceReader = played.value;
    assert.deepEqual(take.actions.map(({ program }) => program), ["stand", "walk", "stand"]);
    const terminal: ReturnType<typeof take.read> = take.read({ filmSecond: take.interval.end });
    if (!terminal.success) assert.fail(JSON.stringify(terminal.errors));
    const end: IAutoMovieVector3 = terminal.value.performers[0]!.root.position;
    assert.ok(
      Math.hypot(end.x, end.z - 2) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `The walk ends away from its goal at ${JSON.stringify(end)}`,
    );
    sdkAssertTake("stand, walk, stand", compiler, take, ["a"], prepared);

    const refused: ReturnType<typeof compiler.motion.author.prepare> =
      compiler.motion.author.prepare(input(AutoMovieMotionHumanChain.subject("a")
        .play({ id: "wait", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 1, sway: -0.01 }) })
        .actions));
    assert.ok(!refused.success);
    assert.ok(refused.errors.some((error) =>
      error.kind === "parameter" && "axis" in error && error.axis === "sway" &&
      "fix" in error && error.fix.length > 0,
    ), JSON.stringify(refused.errors));
  } finally {
    compiler.close();
  }
}
