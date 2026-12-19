import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartOf,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRepeat,
} from "../../../../index";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x, y, z },
      rotation: IDENTITY,
    },
  };
}

let context: IAutoMovieMotionHumanActionContext;
let small: IAutoMovieMotionHumanActionContext;

beforeAll(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
  small = motionActionContext(await humanFixtureBody("f-small"), {});
});

/** Compile a declared repeat as the base of a one-second action. */
function compileRepeat(
  declared: IAutoMovieMotionHumanPartOf<"window" | "start" | "end">,
  entered: IAutoMovieMotionHumanActionContext = context,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  return AutoMovieMotionCompiler.human<"window">({
    type: "human",
    timing: AutoMovieMotionHumanPhases.sequenceResult({
      phases: [{ name: "window", length: 1, fixed: true }],
    }),
    base: { type: "input", operation: "of", index: 0 },
    parts: [],
    policy: {},
  })(entered, { operands: [declared] });
}

function refusal(result: IAutoMovieResult<unknown, IAutoMovieMotionError, unknown>): IAutoMovieMotionError {
  assert.ok(!result.success);
  const finding: IAutoMovieMotionError | undefined = result.errors[0];
  assert.ok(finding !== undefined);
  return finding;
}

function assertCloseAngles(
  actual: readonly [number, number, number] | undefined,
  expected: readonly [number, number, number] | undefined,
): void {
  assert.ok(actual !== undefined && expected !== undefined);
  for (let i = 0; i < 3; ++i)
    assert.ok(Math.abs(actual[i]! - expected[i]!) < 1e-9, `${i}: ${actual[i]} vs ${expected[i]}`);
}

describe("AutoMovieMotionHumanRepeat", () => {
  test("of declares a repeated joint swing that compiles to numbered decisive events, returns to its start and replays the same", () => {
    const stroke: IAutoMovieMotionHumanRepeat.IStroke = {
      type: "joint",
      angles: { head: [12, 0, 0] },
    };
    const declared = AutoMovieMotionHumanRepeat.of<"window" | "start" | "end">({
      stroke,
      count: 2,
      start: "start",
      end: "end",
      cycleSeconds: 0.5,
      events: "turn",
    });
    assert.equal(declared.type, "of");
    const motion = requireMotionValue(compileRepeat(declared));
    const turns = motion.events.filter((event) => event.name.startsWith("turn"));
    assert.deepEqual(turns.map(({ name }) => name), ["turn1", "turn2"]);
    // One decisive point inside each of the two half-second cycles.
    assert.ok(turns[0]!.time > 0 && turns[0]!.time < 0.5);
    assert.ok(turns[1]!.time > 0.5 && turns[1]!.time < 1);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
    const start = read(0, [], undefined, context.entry.posture);
    const first = read(turns[0]!.time, [], undefined, context.entry.posture);
    const end = read(1, [], undefined, context.entry.posture);
    // The neck flexes toward the stroke's +12 degrees and comes back.
    assert.ok(first.joints.head![0] > start.joints.head![0]);
    assertCloseAngles(end.joints.head, start.joints.head);
    const again = requireMotionValue(compileRepeat(AutoMovieMotionHumanRepeat.of<"window" | "start" | "end">({
      stroke,
      count: 2,
      start: "start",
      end: "end",
      cycleSeconds: 0.5,
      events: "turn",
    })));
    const replay = AutoMovieMotionHumanEvaluator.prepareRead(context.body, again);
    assert.deepEqual(replay(turns[0]!.time, [], undefined, context.entry.posture), first);
    // Another body repeats the same cycles on the same instants.
    const other = requireMotionValue(compileRepeat(declared, small));
    assert.deepEqual(
      other.events.filter((event) => event.name.startsWith("turn")).map(({ name, time }) => [name, time]),
      turns.map(({ name, time }) => [name, time]),
    );
  });

  test("of is refused through the compiler for a window that ends before it starts", () => {
    const stroke: IAutoMovieMotionHumanRepeat.IStroke = { type: "joint", angles: { head: [12, 0, 0] } };
    const reversed = refusal(compileRepeat(AutoMovieMotionHumanRepeat.of<"window" | "start" | "end">({
      stroke,
      count: 2,
      start: "end",
      end: "start",
      cycleSeconds: 0.5,
    })));
    assert.equal(reversed.kind, "parameter");
    assert.match(reversed.path, /end$/u);
  });

  test("jointOrbit declares a circling stroke that compiles to clinical joint motion returning to its start", () => {
    const stroke = AutoMovieMotionHumanRepeat.jointOrbit({
      bones: ["head"],
      flexion: 0.5,
      abduction: 0.25,
    });
    assert.deepEqual(stroke, { type: "orbit", bones: ["head"], flexion: 0.5, abduction: 0.25 });
    const motion = requireMotionValue(compileRepeat(AutoMovieMotionHumanRepeat.of<"window" | "start" | "end">({
      stroke,
      count: 2,
      start: "start",
      end: "end",
      cycleSeconds: 0.5,
      events: "rollPeak",
    })));
    assert.equal(motion.events.filter((event) => event.name.startsWith("rollPeak")).length, 2);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
    const start = read(0, [], undefined, context.entry.posture);
    // A quarter cycle in, the orbit is off its start on both axes it circles.
    const quarter = read(0.125, [], undefined, context.entry.posture);
    assert.notEqual(quarter.joints.head![0], start.joints.head![0]);
    assert.notEqual(quarter.joints.head![1], start.joints.head![1]);
    assertCloseAngles(read(1, [], undefined, context.entry.posture).joints.head, start.joints.head);
  });

  test("length declares a phase as long as the repeated stroke at its pace or cycle seconds", () => {
    const stroke: IAutoMovieMotionHumanRepeat.IStroke = {
      type: "between",
      from: { effector: { type: "hand", side: "right" }, target: world(0, 1, 0.4) },
      to: { effector: { type: "hand", side: "right" }, target: world(0, 1, 0.8) },
    };
    const timeline = (operation: IAutoMovieMotionHumanPartOf) =>
      AutoMovieMotionCompiler.human<"stroke">({
        type: "human",
        timing: AutoMovieMotionHumanPhases.sequenceResult({
          phases: [{ name: "stroke", length: AutoMovieMotionHumanRepeat.length(operation) }],
        }),
        base: { type: "entered", props: {} },
        parts: [],
        policy: {},
      })(context);
    const paced = AutoMovieMotionHumanRepeat.of({ stroke, count: 2, start: "start", end: "end", speed: 0.8 });
    assert.deepEqual(AutoMovieMotionHumanRepeat.length(paced), { type: "operation", operation: paced });
    // Each cycle goes 0.4 m out and 0.4 m back at 0.8 m/s: one second per cycle.
    assert.ok(Math.abs(requireMotionValue(timeline(paced)).end - 2) < 1e-12);
    const cycled = AutoMovieMotionHumanRepeat.of({ stroke, count: 3, start: "start", end: "end", cycleSeconds: 0.25 });
    assert.ok(Math.abs(requireMotionValue(timeline(cycled)).end - 0.75) < 1e-12);
    // Twice the pace takes half the time.
    const quick = AutoMovieMotionHumanRepeat.of({ stroke, count: 2, start: "start", end: "end", speed: 1.6 });
    assert.ok(Math.abs(requireMotionValue(timeline(quick)).end - 1) < 1e-12);
  });
});
