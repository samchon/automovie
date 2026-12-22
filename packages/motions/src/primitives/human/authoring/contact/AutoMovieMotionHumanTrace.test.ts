import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTracePolyline,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanTrace } from "./AutoMovieMotionHumanTrace";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts",
  line: 16,
  column: 3,
};

/** A polyline in a level frame at the tool's tip: 15 mm across, then 30 mm on. */
const PATH: IAutoMovieMotionHumanTracePolyline = {
  type: "polyline",
  points: [
    { x: 0, y: 0, z: 0 },
    { x: 0.015, y: 0, z: 0 },
    { x: 0.015, y: 0, z: 0.03 },
  ],
};
const SPEED = 0.06;

const SURFACE: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: -0.15, y: 1.0, z: 0.35 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

function admit<Phase extends string>(
  operation: IAutoMovieMotionHumanOperand<Phase | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<Phase>[],
): void {
  const [action] = humanPerformer(location, "a", [
    {
      name: operation.type,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: operation.type, name: "trace" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { trace: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanTrace", () => {
  test("swipe declares an index-pad stroke across the screen between two authored shares", () => {
    const declared = AutoMovieMotionHumanTrace.swipe<"approach" | "swipe" | "release" | "withdrawn" | "start" | "end">({
      at: ["swipe", "release"],
      side: "right",
      screen: { type: "site", entity: "tablet", site: "glass" },
      from: 0.04 / 0.18,
      to: -0.04 / 0.18,
    });
    assert.equal(declared.type, "traceSwipe");
    assert.deepEqual(declared.props.at, ["swipe", "release"]);
    assert.deepEqual(declared.props.screen, { type: "site", entity: "tablet", site: "glass" });
    admit(declared, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "swipe", length: 0.4, fixed: true },
      { name: "release", length: 0.3, fixed: true },
      { name: "withdrawn", length: 0, event: false },
    ]);
  });

  test("tool and length declare a held tool's tip drawing the polyline at the stated speed", () => {
    const stroke: IAutoMovieMotionHumanPartTraceAlong<"approach" | "stroke" | "start" | "end"> =
      AutoMovieMotionHumanTrace.tool<"approach" | "stroke" | "start" | "end">({
        start: "stroke",
        end: "end",
        effector: { type: "held", prop: "tool", site: "tip" },
        path: PATH,
        frame: SURFACE,
        speed: SPEED,
      });
    assert.equal(stroke.type, "traceAlong");
    const length = AutoMovieMotionHumanTrace.length(stroke as IAutoMovieMotionHumanPartTraceAlong);
    assert.deepEqual(length, { type: "operation", operation: stroke });
    admit(stroke, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "stroke", length },
    ]);
  });

  test("along declares a held-effector polyline trace over its named window", () => {
    const declared = AutoMovieMotionHumanTrace.along<"approach" | "stroke" | "start" | "end">({
      effector: { type: "held", prop: "tool", site: "tip" },
      path: PATH,
      frame: SURFACE,
      start: "stroke",
      end: "end",
    });
    assert.equal(declared.type, "traceAlong");
    assert.deepEqual(declared.props.path, PATH);
    admit(declared, [
      { name: "approach", length: 0.2, fixed: true },
      { name: "stroke", length: 1, fixed: true },
    ]);
  });

  test("amplitude returns a fresh nominal trace range with its path scatter", (): void => {
    const range: Parameters<typeof AutoMovieMotionHumanTrace.amplitude>[0] = {
      key: "test.amplitude", novice: 1, elite: 1, unit: "",
      source: { type: "provisional", missing: "Synthetic range used only to test copy isolation" },
      scatter: [0.1, 0.05],
    };
    const first = AutoMovieMotionHumanTrace.amplitude(range);
    assert.equal(first.novice, 1);
    assert.equal(first.elite, 1);
    assert.equal(first.axis, "path");
    assert.deepEqual(first.scatter, [0.1, 0.05]);
    first.novice = 0.5;
    const second = AutoMovieMotionHumanTrace.amplitude(range);
    assert.equal(second.novice, 1);
    assert.notEqual(first, second);
  });
});
