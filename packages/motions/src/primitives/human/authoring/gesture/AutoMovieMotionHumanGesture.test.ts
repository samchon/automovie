import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sided } from "../../../../internal/social-act/sided";
import { here } from "../../../../internal/test/here";
import { AutoMovieMotionHumanGesture } from "./AutoMovieMotionHumanGesture";
import { analyticHuman } from "../../../../internal/test/motions/analyticHuman";
import {
  humanPerformer,
  motionSession,
  readPerformance,
} from "../../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../../internal/test/motions/movementRig";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { F_SMALL } from "../../../../internal/test/people/F_SMALL";
import { M_AVERAGE } from "../../../../internal/test/people/M_AVERAGE";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";

const location = here();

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
    const result = motionSession().motion.author.program(action.program);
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
    assert.ok(typeof prep === "object" && prep.type === "longest");
    for (const travel of prep.of) assert.ok(typeof travel === "object" && travel.type === "transport" && travel.pace === pace);
    assert.equal(paced.clock.phases[3]?.length, 0.35);
  });

  test("a gesture of both hands lasts until the farther hand arrives", (): void => {
    const near: IAutoMovieMotionFrameTarget = { type: "site", site: "chest" };
    const both = { hold: 0.4, count: 3, cycle: 0.5 };
    for (const [stroke, targets] of [
      [AutoMovieMotionHumanGesture.prepareStroke({ kind: "palmsUp", left: near, right: SITE, hold: 0.4 }), [near, SITE]],
      [AutoMovieMotionHumanGesture.prepareStroke({ kind: "shrug", left: near, right: SITE, hold: 0.4, angles: {} }), [near, SITE]],
      [AutoMovieMotionHumanGesture.prepareStroke({ kind: "palmsTogether", site: SITE, hold: 0.4 }), [SITE, SITE]],
      [AutoMovieMotionHumanGesture.prepareStroke({
        kind: "cheer", from: { left: near, right: SITE }, to: { left: SITE, right: near }, ...both,
      }), [near, SITE]],
      [AutoMovieMotionHumanGesture.prepareStroke({ kind: "clap", site: SITE, apart: 0.1, ...both }), null],
      [AutoMovieMotionHumanGesture.prepareStroke({ kind: "rubHands", site: SITE, slide: 0.05, ...both }), null],
    ] as const) {
      const travel = stroke.clock.phases[0]?.length;
      assert.ok(typeof travel === "object" && travel.type === "longest");
      const reaches = travel.of.map((one) => {
        assert.ok(typeof one === "object" && one.type === "transport" && typeof one.reach === "object" &&
          one.reach.type === "effector");
        return one.reach;
      });
      assert.deepEqual(reaches.map(({ side }) => side), ["left", "right"]);
      if (targets) assert.deepEqual(reaches.map(({ target }) => target), targets);
    }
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
          cycle: 0.35,
          hold: 0.35,
          approach: 0.3,
          retract: 0.3,
          pump,
        });
        const track = AutoMovieMotionHumanChain.subject("a").play({
          id: `pump-${label}-${side}`,
          location,
          ...action,
        });
        const site = side === "left" ? "palmLeft" : "palmRight";
        const prepared = compiler.motion.author.prepare(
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

  test("fistPump leaves approach and retract to compiler transport timing when omitted", (): void => {
    const pump: IAutoMovieMotionHumanGesture.IParamsPump = {
      place: {
        out: { shares: { shoulderHalfWidth: 1 } },
        up: { shares: { stature: 0.72 } },
        forward: { shares: { forearm: 0.9 } },
      },
      drop: 0.45,
    };
    const stroke = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "fistPump",
      side: "right",
      count: 2,
      cycle: 0.4,
      hold: 0.3,
      pump,
    });
    const prep = stroke.clock.phases[0]?.length;
    const retract = stroke.clock.phases[3]?.length;
    assert.ok(typeof prep === "object" && prep.type === "transport");
    assert.ok(typeof retract === "object" && retract.type === "transport");
    assert.deepEqual(stroke.clock.phases[1]?.length, { type: "paced", amount: 2, pace: { amount: 1, seconds: 0.4 } });
    assert.equal(stroke.clock.phases[2]?.length, 0.3);
  });

  test("fistPump forwards invalid non-positive count to compiler refusal without clamping", (): void => {
    const stroke = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "fistPump",
      side: "right",
      count: 0,
      cycle: 0.35,
      hold: 0.3,
      approach: 0.3,
      retract: 0.3,
      pump: {
        place: {
          out: { shares: { shoulderHalfWidth: 1 } },
          up: { shares: { stature: 0.72 } },
          forward: { shares: { forearm: 0.9 } },
        },
        drop: 0.45,
      },
    });
    assert.deepEqual(stroke.clock.phases[1]?.length, { type: "paced", amount: 0, pace: { amount: 1, seconds: 0.35 } });
    const action = AutoMovieMotionHumanEveryday.gesture(stroke);
    const prepared = motionSession().motion.author.prepare({
      type: "performance",
      id: "fist-pump-zero-count",
      location,
      performers: [humanPerformer(location, "a", [action])],
    });
    assert.equal(prepared.success, false);
  });

  test("a gesture with an emblem shapes every digit of its own and no coarse hand shape", (): void => {
    const emblems = [
      "thumbUp", "ok", "victory", "crossed", "count1", "count2", "count3", "count4", "count5", "snap", "quotes",
    ] as const;
    const signatures = new Set<string>();
    for (const shape of emblems) {
      const { operations } = AutoMovieMotionHumanGesture.prepareStroke({
        kind: "stopPalm", side: "right", at: SITE, shape, approach: 0.35, hold: 0.35,
      });
      const sequences = operations.filter((op) => op.type === "handSequence");
      assert.equal(sequences.length, 1, `${shape} produces one handSequence`);
      assert.ok(operations.every((op) => op.type !== "handShape"), `${shape} falls back to a coarse handShape`);
      signatures.add(JSON.stringify(sequences[0]!.props.keys));
    }
    assert.equal(signatures.size, emblems.length, "the emblems have distinct digits");
  });

  test("emblemPose carries the hand to its place in the shape of the emblem, on both hands", (): void => {
    for (const side of ["left", "right"] as const) {
      const place: IAutoMovieMotionFrameTarget = {
        type: "world",
        transform: {
          position: { x: side === "left" ? 0.25 : -0.25, y: 1.3, z: 0.35 },
          // The palm faces ahead and the fingers point up.
          rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
        },
      };
      const stroke = AutoMovieMotionHumanGesture.emblemPose({
        side, at: place, emblem: "victory", hold: 0.4, approach: 0.5, retract: 0.5,
      });
      const held = { type: "between", from: "strokeStart", to: "retract" } as const;
      const region = (name: "indexTip" | "middleTip" | "ringTip" | "palm" | "handBack") =>
        ({ type: "region", region: sided(name, side) }) as const;
      assert.deepEqual(playHumanOperand({
        name: `gesture-emblem-pose-${side}`,
        location,
        phases: stroke.clock,
        declare: () => stroke.operations,
        promises: [
          { type: "meet", a: region("palm"), b: { type: "world", point: place.transform.position }, during: held },
          { type: "past", point: region("palm"), of: region("handBack"), along: { x: 0, y: 0, z: 1 }, during: held, minimum: 0.01 },
          // The two fingers of the sign stand up and apart; the third is folded.
          { type: "apart", a: region("indexTip"), b: region("middleTip"), during: held, minimum: 0.03 },
          { type: "past", point: region("indexTip"), of: region("ringTip"), along: { x: 0, y: 1, z: 0 }, during: held, minimum: 0.04 },
          {
            type: "travel", point: { type: "joint", bone: `${side}Hand` }, from: { type: "film", bound: "start" },
            to: { type: "film", bound: "end" }, maximum: 0.005,
          },
        ],
      }), []);
    }
  });

  test("an emblem shapes both hands of a gesture of two", (): void => {
    const pair = { left: SITE, right: SITE };
    const { operations } = AutoMovieMotionHumanGesture.prepareStroke({
      kind: "cheer", from: pair, to: pair, count: 1, cycle: 0.35, shape: "quotes", approach: 0.35, hold: 0.35,
    });
    assert.deepEqual(
      operations.filter((op) => op.type === "handSequence").map((op) => op.props.side),
      ["left", "right"],
    );
  });
});
