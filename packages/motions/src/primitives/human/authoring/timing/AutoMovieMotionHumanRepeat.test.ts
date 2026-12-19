import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../../internal/test/motions/requireMotionValue";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanMeeting,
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

beforeAll(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

function phasesOf(seconds: number): IAutoMovieMotionHumanPhases<"start" | "end" | "window"> {
  return requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "window", length: seconds, fixed: true }],
    }),
  );
}

function assertCloseAngles(
  actual: readonly [number, number, number] | undefined,
  expected: readonly [number, number, number] | undefined,
): void {
  assert.ok(actual !== undefined && expected !== undefined);
  for (let i = 0; i < 3; ++i)
    assert.ok(Math.abs(actual[i]! - expected[i]!) < 1e-9, `${i}: ${actual[i]} vs ${expected[i]}`);
}

function compilePart(part: IAutoMovieMotionHumanPreparedPart, seconds: number): IAutoMovieMotionHumanPrepared {
  const prepare = AutoMovieMotionCompiler.human<"window">({
    type: "human",
    timing: {
      type: "sequence",
      props: { phases: [{ name: "window", length: seconds, fixed: true }] },
    },
    base: { type: "prepared", index: 0 },
    parts: [],
    policy: {},
  });
  return requireMotionValue(prepare(context, { parts: [part] }));
}

describe("AutoMovieMotionHumanRepeat", () => {
  test("declares and prepares a repeated joint swing with numbered decisive events", () => {
    const phases = phasesOf(1);
    const stroke: IAutoMovieMotionHumanRepeat.IStroke = {
      type: "joint",
      angles: { head: [12, 0, 0] },
    };
    const props: Omit<IAutoMovieMotionHumanRepeat.IOf<"start" | "end" | "window">, "phases"> = {
      stroke,
      count: 2,
      start: "start",
      end: "end",
      cycleSeconds: 0.5,
      events: "turn",
    };
    const declared = AutoMovieMotionHumanRepeat.of(props);
    const declaredPart = requireMotionValue(
      AutoMovieMotionCompiler.human<"window">({
        type: "human",
        timing: {
          type: "sequence",
          props: { phases: [{ name: "window", length: 1, fixed: true }] },
        },
        base: { type: "input", operation: "of", index: 0 },
        parts: [],
        policy: {},
      })(context, { operands: [declared] }),
    );
    const prepared = requireMotionValue(AutoMovieMotionHumanRepeat.of(context, { ...props, phases }));
    const declaredEvents = declaredPart.events.filter((event) => event.name.startsWith("turn"));
    assert.deepEqual(declaredEvents.map(({ name }) => name), ["turn1", "turn2"]);
    assert.deepEqual(prepared.events.map(({ name, time }) => [name, time]), declaredEvents.map(({ name, time }) => [name, time]));
    assert.ok(declaredEvents.every(({ time }, index) => time > 0 && time < 1 && (index === 0 || time > declaredEvents[index - 1]!.time)));
    const motion = compilePart(prepared, 1);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
    const start = read(0, [], undefined, context.entry.posture);
    const quarter = read(declaredEvents[0]!.time, [], undefined, context.entry.posture);
    const threeQuarter = read(declaredEvents[1]!.time, [], undefined, context.entry.posture);
    const end = read(1, [], undefined, context.entry.posture);
    assert.notDeepEqual(quarter.joints.head, start.joints.head);
    assert.notDeepEqual(threeQuarter.joints.head, quarter.joints.head);
    assertCloseAngles(end.joints.head, start.joints.head);
    const again = compilePart(requireMotionValue(AutoMovieMotionHumanRepeat.of(context, { ...props, phases })), 1);
    const repeat = AutoMovieMotionHumanEvaluator.prepareRead(context.body, again);
    assert.deepEqual(repeat(declaredEvents[0]!.time, [], undefined, context.entry.posture), quarter);
    const reversed = AutoMovieMotionHumanRepeat.of(context, {
      ...props,
      phases,
      start: "end",
      end: "start",
    });
    assert.ok(!reversed.success);
    assert.equal(readMotionFinding(reversed).path, "end");
    assert.equal(reversed.value, null);
    const zero = AutoMovieMotionHumanRepeat.of(context, { ...props, phases, count: 0 });
    assert.ok(!zero.success);
    assert.equal(readMotionFinding(zero).path, "count");
  });

  test("declares a joint orbit and repeats it as clinical joint motion when compiled", () => {
    const phases = phasesOf(1);
    const stroke = AutoMovieMotionHumanRepeat.jointOrbit({
      bones: ["head"],
      flexion: 0.5,
      abduction: 0.25,
    });
    assert.equal(stroke.type, "orbit");
    const prepared = AutoMovieMotionHumanRepeat.of(context, {
      phases,
      stroke,
      count: 2,
      start: "start",
      end: "end",
      cycleSeconds: 0.5,
      events: "rollPeak",
    } as IAutoMovieMotionHumanRepeat.IOf<"start" | "end" | "window">);
    const part = requireMotionValue(prepared);
    assert.equal(part.events.length, 2);
    const motion = compilePart(part, 1);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
    const start = read(0, [], undefined, context.entry.posture);
    const mid = read(0.25, [], undefined, context.entry.posture);
    assert.notDeepEqual(mid.joints.head, start.joints.head);
    assertCloseAngles(read(1, [], undefined, context.entry.posture).joints.head, start.joints.head);
  });

  test("declares and reads a repeated stroke's length by pace or cycle seconds, refusing an impossible count or speed", () => {
    const stroke: IAutoMovieMotionHumanRepeat.IStroke = {
      type: "between",
      from: { effector: { type: "hand", side: "right" }, target: world(0, 1, 0.4) },
      to: { effector: { type: "hand", side: "right" }, target: world(0, 1, 0.8) },
    };
    const paced = AutoMovieMotionHumanRepeat.length(context, {
      stroke,
      count: 2,
      speed: 0.8,
    });
    assert.ok(Math.abs(requireMotionValue(paced) - 2) < 1e-12);
    const timed = requireMotionValue(AutoMovieMotionHumanRepeat.length(context, {
      stroke,
      count: 3,
      cycleSeconds: 0.25,
    }));
    assert.ok(Math.abs(timed - 0.75) < 1e-12);
    const operation = AutoMovieMotionHumanRepeat.of({
      stroke,
      count: 2,
      start: "start",
      end: "end",
      speed: 0.8,
    });
    const length = AutoMovieMotionHumanRepeat.length(operation);
    const timeline = requireMotionValue(
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        phases: [{ name: "stroke", length }],
      }),
    );
    assert.ok(Math.abs(timeline.end - 2) < 1e-12);
    const badCount = AutoMovieMotionHumanRepeat.length(context, {
      stroke,
      count: 0,
      cycleSeconds: 0.5,
    });
    assert.ok(!badCount.success);
    assert.equal(readMotionFinding(badCount).path, "count");
    assert.equal(badCount.value, null);
    const badSpeed = AutoMovieMotionHumanRepeat.length(context, {
      stroke,
      count: 2,
      speed: 0,
    });
    assert.ok(!badSpeed.success);
    assert.equal(readMotionFinding(badSpeed).path, "speed");
  });

  test("reports where each repeated stroke starts and refuses a stroke that starts where the hand already is", () => {
    const target = world(0.2, 1.1, 0.5);
    const hand = { type: "hand", side: "right" } as const;
    const between = AutoMovieMotionHumanRepeat.start(context, {
      stroke: {
        type: "between",
        from: { effector: hand, target },
        to: { effector: hand, target: world(0.2, 1.1, 0.7) },
      },
    });
    assert.deepEqual(requireMotionValue(between), target);
    const slide = AutoMovieMotionHumanRepeat.start(context, {
      stroke: { type: "slide", goal: target, along: { x: 0, y: 0, z: 1 }, travel: 0.1 },
    });
    assert.deepEqual(requireMotionValue(slide), target);
    const pivot = AutoMovieMotionHumanRepeat.start(context, {
      stroke: { type: "pivot", goal: target, about: "wrist", angle: 20 },
    });
    assert.deepEqual(requireMotionValue(pivot), target);
    const frame = world(0, 1, 0.4);
    const point = { x: 0.05, y: 0.02, z: 0.03 } as const;
    const trace = AutoMovieMotionHumanRepeat.start(context, {
      stroke: {
        type: "trace",
        effector: hand,
        frame,
        path: { type: "polyline", points: [point, { x: 0.1, y: 0.02, z: 0.03 }] },
      },
    });
    const offset = requireMotionValue(trace);
    assert.equal(offset.type, "offset");
    if (offset.type === "offset") {
      assert.deepEqual(offset.of, frame);
      assert.ok(Math.abs(offset.transform.position.x - point.x) < 1e-12);
    }
    const shared = AutoMovieMotionHumanMeeting.share({
      kind: "highFive",
      roles: [
        { name: "initiator", subject: context.subject, side: "right" },
        { name: "responder", subject: "partner", side: "right" },
      ],
    });
    const meeting = AutoMovieMotionHumanRepeat.start(context, {
      stroke: { type: "meeting", meeting: shared, amplitude: 0.02 },
    });
    assert.deepEqual(requireMotionValue(meeting), shared.frames.initiator);
    for (const stroke of [
      { type: "twist", effector: { type: "held", subject: "tool", site: "axis" }, angle: 20 },
      { type: "aim", effector: hand, axis: { x: 0, y: 0, z: 1 }, between: [target, target] },
      { type: "joint", angles: { head: [10, 0, 0] } },
      { type: "orbit", bones: ["head"], flexion: 0.5, abduction: 0.2 },
    ] as readonly IAutoMovieMotionHumanRepeat.IStroke[]) {
      const refused = AutoMovieMotionHumanRepeat.start(context, { stroke });
      assert.ok(!refused.success);
      assert.equal(readMotionFinding(refused).path, "stroke");
      assert.equal(refused.value, null);
    }
  });
});
