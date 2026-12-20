import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanPulses,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanSecondary as Secondary } from "../../../../index";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts",
  line: 12,
  column: 3,
};

describe("AutoMovieMotionHumanSecondary", () => {
  test("affect and breath declare additive secondary layers with authored pulse trains and exertion", () => {
    const laugh: IAutoMovieMotionHumanPulses = {
      name: "laugh",
      time: 1,
      duration: 2.5,
      amplitude: 0.5,
      seed: "trial",
      pulses: [{
        angles: [{ bone: "chest", x: 4 }],
        pattern: {
          type: "train",
          interval: 0.25,
          beat: [{ seconds: 0, value: 0 }, { seconds: 0.1, value: 1 }, { seconds: 0.25, value: 0 }],
        },
      }],
    };
    assert.deepEqual(Secondary.affect([laugh]), { type: "affect", displays: [laugh] });

    assert.deepEqual(Secondary.breath(), { type: "breath" });
    assert.deepEqual(
      Secondary.breath({ rate: 15, exertion: [{ start: 0, end: 4.5, level: 1, recovery: 2 }] }),
      { type: "breath", rate: 15, exertion: [{ start: 0, end: 4.5, level: 1, recovery: 2 }] },
    );
  });

  test("follow declares a limp driven chain that admits in a program and refuses preparation as service", () => {
    const explicit = Secondary.follow<"start" | "hold" | "limp" | "end">({
      chain: ["leftHand"],
      driver: "leftLowerArm",
      start: "limp",
      end: "end",
      frequency: 2,
      damping: 0.7,
    });
    assert.deepEqual(explicit, {
      type: "follow",
      props: {
        chain: ["leftHand"],
        driver: "leftLowerArm",
        start: "limp",
        end: "end",
        frequency: 2,
        damping: 0.7,
      },
    });

    const defaulted = Secondary.follow<"start" | "hold" | "limp" | "end">({
      chain: ["leftHand"],
      driver: "leftLowerArm",
      start: "limp",
      end: "end",
    });
    assert.equal(defaulted.props.frequency, undefined);
    assert.equal(defaulted.props.damping, undefined);

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "secondary-follow",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "follow",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "input", operation: "follow", name: "swing" },
            parts: [],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "hold", length: 0.6, fixed: true, event: false },
                { name: "limp", length: 1.4, fixed: true, event: false },
              ],
            },
            operands: { swing: explicit },
          },
        }]),
      ],
    };
    const action = performance.performers[0]!.actions[0]!;
    assert.ok(action.program.type === "program");
    const compiled = motionSession().motion.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));

    const prepared = motionSession().motion.prepare(performance);
    assert.equal(prepared.success, false);
    assert.ok(prepared.errors.some((error) => error.kind === "service"));
  });
});
