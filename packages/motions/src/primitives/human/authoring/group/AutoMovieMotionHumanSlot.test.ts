import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanSlot as Slot } from "../../../../index";
import { heldPose, humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanSlot.test.ts",
  line: 10,
  column: 3,
};

describe("AutoMovieMotionHumanSlot", () => {
  test("claim and frame declare site reservations and station targets", () => {
    const seatClaim = Slot.claim<string>({
      entity: "chair",
      site: "seat",
      role: "seat",
      start: "hold",
      end: "end",
    });
    assert.deepEqual(seatClaim, {
      type: "claim",
      props: { entity: "chair", site: "seat", role: "seat", start: "hold", end: "end" },
    });

    const gripClaim = Slot.claim<string>({
      entity: "trolley",
      site: "handle",
      role: "grip",
      hand: "right",
      start: "hold",
      end: "after",
    });
    assert.deepEqual(gripClaim, {
      type: "claim",
      props: { entity: "trolley", site: "handle", role: "grip", hand: "right", start: "hold", end: "after" },
    });

    const station = Slot.frame({ entity: "trolley", site: "handle", posture: "stand" });
    assert.deepEqual(station, { type: "station", entity: "trolley", site: "handle", posture: "stand" });

    for (const op of [seatClaim, gripClaim]) {
      const [action] = humanPerformer(location, "a", [{
        name: "keep",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "input", operation: "claim", name: "slot" }],
          policy: {},
        },
        binding: {
          timing: { phases: [{ name: "wait", length: 0.2, fixed: true, event: false }, { name: "hold", length: 1, fixed: true }] },
          operands: { slot: op },
        },
      }]).actions;
      assert.ok(action?.program.type === "program");
      const compiled = motionSession().motion.program(action.program);
      if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
    }
  });

  test("grip claim without an entered grip and station frame resolution are refused explicitly", () => {
    const gripOnly: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "slot-grip-without-hold",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "keep",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "claim", name: "slot" }],
            policy: {},
          },
          binding: {
            timing: { phases: [{ name: "hold", length: 1, fixed: true }] },
            operands: {
              slot: Slot.claim<string>({ entity: "trolley", site: "handle", role: "grip", hand: "right", start: "start", end: "end" }),
            },
          },
        }]),
      ],
    };
    const refusedClaim = motionSession().motion.prepare(gripOnly);
    assert.equal(refusedClaim.success, false);

    const compiler = motionSession();
    const prepared = compiler.motion.prepare({
      type: "performance",
      id: "slot-station-frame",
      location,
      performers: [humanPerformer(location, "a", [heldPose("stand", 0.5)])],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const stationFrame = compiler.motion.frame(
      prepared.value,
      "a",
      Slot.frame({ entity: "trolley", site: "handle", posture: "stand" }),
      { filmSecond: 0 },
    );
    assert.equal(stationFrame.success, false);
    assert.ok(stationFrame.errors.some((error) => error.kind === "service"));
  });
});
