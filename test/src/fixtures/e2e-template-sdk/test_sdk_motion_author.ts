import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerMotion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { sdkAssertTake } from "./internal/sdkAssertTake";
import { sdkBody } from "./internal/sdkBody";

/** Bind a bell press, inspect its displayed fingertip and diagnose refused uses. */
export function test_sdk_motion_author(): void {
  const location: IAutoMovieCompilerLocation = {
    file: "test_sdk_motion_author.ts", line: 21, column: 1,
  };
  // Authored 30-degree heading and world landmark 0.45 m ahead, 0.15 m right.
  const yaw: IAutoMovieQuaternion = { x: 0, y: 0.25881904510252074, z: 0, w: 0.9659258262890683 };
  const bell: IAutoMovieVector3 = { x: 0.4950961894323342, y: 1.25, z: 0.6647114317029974 };
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: bell, rotation: yaw },
  };
  const law: IAutoMovieMotionHumanComposition<string, string> = {
    type: "human",
    timing: {
      type: "sequence",
      props: {
        phases: [
          { name: "reach", length: { type: "transport", reach: 0.5, pace: { amount: 0.5, seconds: 0.5 } }, event: false },
          { name: "press", length: 0.3, still: true },
          { name: "release", length: { type: "transport", reach: 0.5, pace: { amount: 0.5, seconds: 0.5 } } },
        ],
      },
    },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "reachArm", name: "arm" },
      { type: "input", operation: "lookAt", name: "gaze" },
    ],
    policy: { decisive: "press" },
  };
  function input(hold: number = 0.3, after: string = "after"): IAutoMovieMotionPerformance {
    const quiet = (id: string, seconds: number): IAutoMovieMotionPerformance.IAction =>
      AutoMovieMotionHumanChain.subject("a").play({
        id,
        location,
        ...AutoMovieMotionHumanEveryday.stand({ hold: seconds, sway: 0 }),
        name: "quiet",
      }).actions[0]!;
    const press: IAutoMovieMotionPerformance.IAction = {
      id: "ring",
      location,
      program: {
        type: "program", id: "pressBell", location,
        parameters: [
          { type: "human", name: "actor" },
          { type: "seconds", clock: "duration", name: "hold", minimum: 0.05, maximum: 2 },
        ],
        commands: [{ type: "compose", id: "action", location, input: "actor", law }],
        outputs: ["action"],
      },
      bindings: [
        { type: "seconds", name: "hold", value: hold },
        {
          type: "human", name: "actor", performer: "a",
          binding: {
            lengths: { press: hold },
            operands: {
              arm: {
                type: "reachArm",
                props: {
                  side: "right", shape: "point", start: "start", back: "end",
                  stages: [{
                    type: "goal", start: "press", end: "release",
                    goal: {
                      effector: { type: "hand", side: "right", surface: "indexTip" },
                      target,
                      offset: {
                        position: { x: 0, y: 0, z: 0 },
                        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
                      },
                    },
                  }],
                },
              },
              gaze: {
                type: "lookAt",
                props: { start: "start", end: "end", target, recruit: "head" },
              },
            },
          },
        },
      ],
    };
    return {
      type: "performance", id: "sdk-author", location,
      performers: [{
        id: "a", location, seed: "sdk-author",
        source: {
          type: "spawn",
          subject: sdkBody("a-body"),
          frame: { position: { x: 0.4, y: 0, z: 0.2 }, rotation: yaw },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: [quiet("settle", 0.6), press, quiet(after, 0.4)],
      }],
    };
  }
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const started: number = performance.now();
    const played: ReturnType<typeof compiler.motion.author.prepare> = compiler.motion.author.prepare(input(), {
      shapes: ["a"], keypoints: ["a"], mass: ["a"],
      frames: [{ type: "display-site", performer: "a", path: ["indexTipRight"] }],
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const take: IAutoMoviePerformanceReader = played.value;
    const prepared: number = performance.now() - started;
    assert.deepEqual(take.actions.map(({ program }) => program), ["quiet", "pressBell", "quiet"]);
    const ring: IAutoMoviePerformanceReader.IAction = take.actions[1]!;
    assert.equal(ring.interval.start, 0.6);
    const press: IAutoMoviePerformanceReader.IEvent | undefined = ring.events.find(({ name }) => name === "press");
    assert.ok(press);
    assert.equal(press.filmSecond, ring.interval.start + 0.5);
    assert.equal(ring.decisive, press.filmSecond);
    const sample: ReturnType<typeof take.read> = take.read({ filmSecond: press.filmSecond });
    if (!sample.success) assert.fail(JSON.stringify(sample.errors));
    const site: IAutoMoviePerformanceReader.IFrame = sample.value.performers[0]!.frames[0]!;
    assert.equal(site.type, "display-site");
    assert.deepEqual(site.path, ["indexTipRight"]);
    const tip: IAutoMovieVector3 = site.world.translation;
    const miss: number = Math.hypot(tip.x - bell.x, tip.y - bell.y, tip.z - bell.z);
    assert.ok(
      miss <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
      `The finger presses ${miss} m beside the bell`,
    );
    sdkAssertTake("an authored template and a specialized stand", compiler, take, ["a"], prepared);

    const repeated: ReturnType<typeof compiler.motion.author.prepare> =
      compiler.motion.author.prepare(input(0.3, "settle"));
    assert.ok(!repeated.success);
    assert.ok(repeated.errors.some((error) =>
      error.kind === "parameter" && "axis" in error &&
      error.axis === "anchor" && error.value === "settle",
    ), JSON.stringify(repeated.errors));

    const invalid: IAutoMovieMotionPerformance = input(5);
    const outside: ReturnType<typeof compiler.motion.author.prepare> = compiler.motion.author.prepare(invalid);
    assert.ok(!outside.success);
    const report: ReturnType<typeof compiler.motion.audit.diagnose> = compiler.motion.audit.diagnose(invalid);
    if (!report.success) assert.fail(JSON.stringify(report.errors));
    const failed: IAutoMovieCompilerMotion.IOutcome | undefined = report.value.find((row) => row.action === "ring");
    assert.ok(failed && !failed.outcome.success);
    assert.equal(failed.outcome.value, null);
    assert.ok(failed.findings.some((bounded) =>
      bounded.kind === "parameter" && bounded.axis === "hold" && bounded.value === 5 &&
      bounded.feasible?.kind === "range" && bounded.feasible.minimum === 0.05 &&
      bounded.feasible.maximum === 2 && bounded.performer === "a" &&
      bounded.act === "pressBell" && bounded.instance === 1 && bounded.fix.includes("hold"),
    ), JSON.stringify(failed.findings));
    assert.deepEqual(report.value.flatMap(({ outcome }) =>
      outcome.success ? [outcome.value.program] : [],
    ), ["quiet", "quiet"]);
  } finally {
    compiler.close();
  }
}
