import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanGesture } from "./AutoMovieMotionHumanGesture";
import { analyticHuman } from "../../../../internal/test/motions/analyticHuman";
import {
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../../internal/test/motions/movementRig";
import { F_SMALL } from "../../../../internal/test/people/F_SMALL";
import { M_AVERAGE } from "../../../../internal/test/people/M_AVERAGE";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGesture.test.ts",
  line: 10,
  column: 3,
};

const SITE: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: {
    position: { x: 0, y: 1.25, z: 0.3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe("AutoMovieMotionHumanGesture.prepareStroke", () => {
  test("palmsTogether declares a four-phase clock and paired palm contact meeting at the authored site", (): void => {
    const stroke = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "palmsTogether",
      site: SITE,
      hold: 0.6,
    });
    assert.deepEqual(
      stroke.clock.phases.map(({ name }) => name),
      ["prepare", "strokeStart", "strokeEnd", "retract"],
    );
    assert.equal(stroke.clock.phases[2]?.length, 0.6);
    assert.equal(stroke.operations.length, 1);
    const meet = stroke.operations[0];
    assert.ok(meet?.type === "reachBoth");
    const [left] = meet.props.left.stages;
    const [right] = meet.props.right.stages;
    assert.ok(left?.type === "goal" && right?.type === "goal");
    assert.deepEqual(left.goal.target, {
      type: "aimed",
      at: SITE,
      toward: {
        type: "offset",
        of: SITE,
        transform: {
          position: { x: -1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      roll: SITE,
    });
    assert.deepEqual(right.goal.target, { type: "site", site: "palmLeft" });

    const [action] = humanPerformer(location, "a", [
      {
        name: "palmsTogether",
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "entered", props: {} },
          parts: [{ type: "inputs", name: "stroke", over: ["base"] }],
          policy: { decisive: "strokeStart" },
        },
        binding: { timing: stroke.clock, groups: { stroke: stroke.operations } },
      },
    ]).actions;
    assert.ok(action?.program.type === "program");
    const result = motionSession().motion.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  });

  test("returns an already authored stroke verbatim", (): void => {
    const authored = {
      clock: {
        phases: [
          { name: "prepare", length: 0.3, fixed: true, event: false },
          { name: "strokeStart", length: 0.5, fixed: true },
          { name: "strokeEnd", length: 0.2, fixed: true },
          { name: "retract", length: 0.3, fixed: true },
        ],
      },
      operations: [],
    } as const;
    assert.equal(AutoMovieMotionHumanGesture.prepareStroke(authored), authored);
  });

  test("palmsTogether forwards explicit approach seconds and transport pace without defaults", (): void => {
    const pace = { amount: 0.6, seconds: 1 };
    const paced = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "palmsTogether",
      site: SITE,
      hold: 0.5,
      approach: pace,
      retract: 0.35,
    });
    const prep = paced.clock.phases[0]?.length;
    assert.ok(typeof prep === "object" && prep.type === "transport");
    assert.deepEqual(prep.pace, pace);
    assert.equal(paced.clock.phases[3]?.length, 0.35);
  });

  test("fistPump mirrors authored lateral placement and neutral fist facing on left and right sides across bodies", (): void => {
    const pump: IAutoMovieMotionHumanGesture.IParamsPump = {
      place: {
        out: { shares: { shoulderHalfWidth: 1 } },
        up: { shares: { stature: 0.72 } },
        forward: { shares: { forearm: 0.9 } },
      },
      drop: 0.45,
    };
    const compiler = motionSession();
    for (const [label, person] of [
      ["m-average", M_AVERAGE],
      ["f-small", F_SMALL],
    ] as const) {
      const lateralBySide: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
      for (const side of ["left", "right"] as const) {
        const action = AutoMovieMotionHumanEveryday.gesture({
          kind: "fistPump",
          side,
          count: 1,
          hold: 0.35,
          pump,
        });
        const track = AutoMovieMotionHumanChain.subject("a").play({
          id: `pump-${label}-${side}`,
          location,
          ...action,
        });
        const site = side === "left" ? "palmLeft" : "palmRight";
        const prepared = compiler.motion.prepare(
          {
            type: "performance",
            id: `fist-pump-${label}-${side}`,
            location,
            performers: [
              {
                id: "a",
                location,
                source: {
                  type: "spawn",
                  subject: analyticHuman({ id: `${label}-${side}-body`, location, person }),
                  frame: movementRig.ORIGIN,
                },
                actions: track.actions,
              },
            ],
          },
          { frames: [{ performer: "a", type: "site", path: [site] }] },
        );
        if (!prepared.success) assert.fail(`${label} ${side}: ${JSON.stringify(prepared.errors)}`);
        const top = readPerformance(prepared.value, 0.3).performers[0]!.frames[0]!.world.translation;
        const bottom = readPerformance(prepared.value, 0.475).performers[0]!.frames[0]!.world.translation;
        const held = readPerformance(prepared.value, 0.8).performers[0]!.frames[0]!.world.translation;
        const sign: number = side === "left" ? 1 : -1;
        assert.ok(sign * top.x > 0.1, `${label} ${side}: expected outward lateral x, got ${top.x}`);
        assert.ok(top.y - bottom.y > 0.05, `${label} ${side}: expected downward pump drop, got top=${top.y} bottom=${bottom.y}`);
        assert.ok(Math.abs(held.y - top.y) < 0.02, `${label} ${side}: expected hold near top, got top=${top.y} held=${held.y}`);
        lateralBySide[side] = top.x;
      }
      assert.ok(
        Math.abs(lateralBySide.left + lateralBySide.right) < 0.015,
        `${label}: expected symmetric left/right x, got left=${lateralBySide.left} right=${lateralBySide.right}`,
      );
    }
  });

  test("fistPump plays default chest-height placement on left and right sides", (): void => {
    const compiler = motionSession();
    const lateralBySide: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
    for (const side of ["left", "right"] as const) {
      const action = AutoMovieMotionHumanEveryday.gesture({
        kind: "fistPump",
        side,
        count: 1,
        hold: 0.3,
      });
      const site = side === "left" ? "palmLeft" : "palmRight";
      const prepared = compiler.motion.prepare(
        {
          type: "performance",
          id: `fist-pump-default-${side}`,
          location,
          performers: [humanPerformer(location, "a", [action])],
        },
        { frames: [{ performer: "a", type: "site", path: [site] }] },
      );
      if (!prepared.success) assert.fail(`default ${side}: ${JSON.stringify(prepared.errors)}`);
      const top = readPerformance(prepared.value, 0.3).performers[0]!.frames[0]!.world.translation;
      const bottom = readPerformance(prepared.value, 0.475).performers[0]!.frames[0]!.world.translation;
      const sign: number = side === "left" ? 1 : -1;
      assert.ok(sign * top.x > 0.1, `default ${side}: expected outward lateral x, got ${top.x}`);
      assert.ok(top.y - bottom.y > 0.04, `default ${side}: expected downward drop, got top=${top.y} bottom=${bottom.y}`);
      lateralBySide[side] = top.x;
    }
    assert.ok(
      Math.abs(lateralBySide.left + lateralBySide.right) < 0.015,
      `default: expected symmetric x, got left=${lateralBySide.left} right=${lateralBySide.right}`,
    );
  });

  test("fistPump forwards invalid non-positive count to compiler refusal without clamping", (): void => {
    const stroke = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "fistPump",
      side: "right",
      count: 0,
      hold: 0.3,
    });
    assert.equal(stroke.clock.phases[1]?.length, 0);
    const action = AutoMovieMotionHumanEveryday.gesture(stroke);
    const prepared = motionSession().motion.prepare({
      type: "performance",
      id: "fist-pump-zero-count",
      location,
      performers: [humanPerformer(location, "a", [action])],
    });
    assert.equal(prepared.success, false);
  });
});
