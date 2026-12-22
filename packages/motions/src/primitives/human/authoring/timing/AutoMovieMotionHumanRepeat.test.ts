import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanRepeat as Repeat } from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanRepeat.test.ts",
  line: 12,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

describe("AutoMovieMotionHumanRepeat", () => {
  test("of, jointOrbit and length declare repeated strokes and operation-backed phase lengths", () => {
    const jointStroke: IAutoMovieMotionHumanRepeat.IStroke = {
      type: "joint",
      angles: { head: [12, 0, 0] },
    };
    const joint = Repeat.of<"window" | "start" | "end">({
      stroke: jointStroke,
      count: 2,
      start: "start",
      end: "end",
      cycleSeconds: 0.5,
      events: "turn",
    });
    assert.deepEqual(joint, {
      type: "of",
      props: { stroke: jointStroke, count: 2, start: "start", end: "end", cycleSeconds: 0.5, events: "turn" },
    });

    const orbit = Repeat.jointOrbit({ bones: ["head"], flexion: 0.5, abduction: 0.25 });
    assert.deepEqual(orbit, { type: "orbit", bones: ["head"], flexion: 0.5, abduction: 0.25 });

    const betweenStroke: IAutoMovieMotionHumanRepeat.IStroke = {
      type: "between",
      from: { effector: { type: "hand", side: "right" }, target: world(0, 1, 0.4) },
      to: { effector: { type: "hand", side: "right" }, target: world(0, 1, 0.8) },
    };
    const paced = Repeat.of({ stroke: betweenStroke, count: 2, start: "start", end: "end", speed: 0.8 });
    assert.deepEqual(Repeat.length(paced), { type: "operation", operation: paced });

    const [action] = humanPerformer(location, "a", [{
      name: "repeat",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "of", name: "stroke" },
        parts: [],
        policy: {},
      },
      binding: {
        timing: { phases: [{ name: "window", length: 1, fixed: true }] },
        operands: { stroke: joint },
      },
    }]).actions;
    assert.ok(action?.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  });

  test("prepare refuses repeated stroke operations as service until the repeat law is bound", () => {
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "repeat-service",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "repeat",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "of", name: "stroke" },
            parts: [],
            policy: {},
          },
          binding: {
            timing: { phases: [{ name: "window", length: 1, fixed: true }] },
            operands: {
              stroke: Repeat.of({
                stroke: Repeat.jointOrbit({ bones: ["head"], flexion: 0.5, abduction: 0.25 }),
                count: 2,
                start: "start",
                end: "end",
                cycleSeconds: 0.5,
              }),
            },
          },
        }]),
      ],
    };
    const prepared = motionSession().motion.author.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });
});
