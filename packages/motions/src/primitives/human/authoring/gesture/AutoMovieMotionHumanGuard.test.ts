import type {
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPhasesEntered,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanGuard } from "../../../../index";

function byLimbInterval(
  interval: IAutoMovieMotionHumanPhasesEntered["interval"],
): IAutoMovieMotionHumanPhasesEntered.IByLimb | undefined {
  if (interval === undefined || interval === null || typeof interval !== "object")
    return undefined;
  const candidate = interval as {
    limb?: unknown;
    side?: unknown;
    same?: unknown;
    alternating?: unknown;
  };
  return (candidate.limb === "hand" || candidate.limb === "foot") &&
    candidate.side !== undefined &&
    candidate.same !== undefined &&
    candidate.alternating !== undefined
    ? candidate as IAutoMovieMotionHumanPhasesEntered.IByLimb
    : undefined;
}

describe("AutoMovieMotionHumanGuard", () => {
  test("stance names the lead or rear foot as a stance side rule", (): void => {
    for (const foot of ["lead", "rear"] as const) {
      const rule = AutoMovieMotionHumanGuard.stance(foot);
      assert.deepEqual(rule, { type: "stance", foot });
      assert.notEqual(AutoMovieMotionHumanGuard.stance(foot), rule);
    }
  });

  test("opponent places a surface patch on a virtual target and keeps the authored line and range", (): void => {
    const middle = AutoMovieMotionHumanGuard.opponent();
    assert.equal(middle.type, "surfacePatch");
    const middleCentre = middle.of as typeof middle.of & {
      kind?: string;
      line?: string;
      range?: number;
    };
    assert.equal(middleCentre.kind, "none");
    assert.equal(middleCentre.line, undefined);
    assert.equal(middleCentre.range, undefined);
    assert.deepEqual(middle.placement, { type: "offset", up: 0, out: 0 });
    const high = AutoMovieMotionHumanGuard.opponent({ line: "high", range: 0.6 });
    assert.equal(high.type, "surfacePatch");
    const highCentre = high.of as typeof high.of & {
      kind?: string;
      line?: string;
      range?: number;
    };
    assert.equal(highCentre.kind, "none");
    assert.equal(highCentre.line, "high");
    assert.equal(highCentre.range, 0.6);
    assert.notEqual(high, middle);
    assert.deepEqual(AutoMovieMotionHumanGuard.opponent(), middle);
  });

  test("delivery carries the authored blow timing, side rule and hand intervals", (): void => {
    const same = {
      key: "guard.same",
      novice: 0.15,
      elite: 0.3,
      unit: "s" as const,
      source: { type: "provisional" as const, missing: "an interval study" },
    };
    const alternating = { ...same, key: "guard.alternating", novice: 0.2, elite: 0.4 };
    const lone = { ...same, key: "guard.lone", novice: 0.25, elite: 0.45 };
    const side = AutoMovieMotionHumanGuard.stance("lead");
    const delivery: IAutoMovieMotionHumanPhasesEntered = AutoMovieMotionHumanGuard.delivery({
      family: "punch",
      contact: "impact",
      side,
      lone,
      intervals: { same, alternating },
      least: 0.12,
      share: 0.5,
    });
    assert.equal(delivery.type, "entered");
    assert.equal(delivery.family, "punch");
    assert.equal(delivery.event, "impact");
    assert.deepEqual(delivery.interval, {
      limb: "hand",
      side,
      same: { type: "range", range: same },
      alternating: { type: "range", range: alternating },
    });
    assert.equal(delivery.share, 0.5);
    assert.equal(delivery.least, 0.12);
    assert.deepEqual(delivery.otherwise, { type: "range", range: lone });

    const whole = AutoMovieMotionHumanGuard.delivery({
      family: "punch",
      contact: "impact",
      side,
      lone: { ...lone, novice: 0.35, elite: 0.55 },
      intervals: { same, alternating: { ...alternating, novice: 0.25 } },
      least: 0.18,
    });
    assert.equal("share" in whole, false);
    assert.equal(whole.least, 0.18);
    assert.notDeepEqual(whole.otherwise, delivery.otherwise);
    const wholeInterval = byLimbInterval(whole.interval);
    const deliveryInterval = byLimbInterval(delivery.interval);
    if (wholeInterval === undefined || deliveryInterval === undefined)
      assert.fail("delivery must carry a by-limb interval");
    assert.notDeepEqual(wholeInterval.alternating, deliveryInterval.alternating);
  });

  test("hold guards both hands or the chosen hand and changes carriage with the guard style", (): void => {
    const both = AutoMovieMotionHumanGuard.hold({ start: "start", end: "end" });
    assert.equal(both.type, "sided");
    const sided: IAutoMovieMotionHumanPartSided = both;
    assert.equal(sided.by.type, "stance");
    assert.equal(sided.left.type, "reachBoth");
    assert.equal(sided.right.type, "reachBoth");
    const leftBoth = sided.left as IAutoMovieMotionHumanPartReachBoth;
    const rightBoth = sided.right as IAutoMovieMotionHumanPartReachBoth;
    assert.equal(leftBoth.props.left.side, "left");
    assert.equal(leftBoth.props.right.side, "right");
    assert.equal(rightBoth.props.left.side, "left");
    assert.equal(rightBoth.props.right.side, "right");

    const rear = AutoMovieMotionHumanGuard.hold({
      start: "start",
      end: "end",
      lead: "right",
      hand: "rear",
    });
    assert.equal(rear.type, "reachArm");
    assert.equal((rear as IAutoMovieMotionHumanPartReachArm).props.side, "left");
    const lead = AutoMovieMotionHumanGuard.hold({
      start: "start",
      end: "end",
      lead: "left",
      hand: "lead",
    });
    assert.equal(lead.type, "reachArm");
    assert.equal((lead as IAutoMovieMotionHumanPartReachArm).props.side, "left");

    const boxing = AutoMovieMotionHumanGuard.hold({
      start: "start",
      end: "end",
      lead: "left",
      hand: "left",
      style: "boxing",
    }) as IAutoMovieMotionHumanPartReachArm;
    const kickboxing = AutoMovieMotionHumanGuard.hold({
      start: "start",
      end: "end",
      lead: "left",
      hand: "left",
      style: "kickboxing",
    }) as IAutoMovieMotionHumanPartReachArm;
    assert.notDeepEqual(boxing.props.stages, kickboxing.props.stages);
    assert.equal(boxing.props.side, "left");
    assert.equal(kickboxing.props.side, "left");
    assert.deepEqual(
      AutoMovieMotionHumanGuard.hold({ start: "start", end: "end" }),
      both,
    );
  });

  test("take returns footwork, a chin tuck and a trunk turn in order for the authored lead and facing", (): void => {
    const facing = { type: "world" as const, transform: {
      position: { x: 1, y: 0, z: 1 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    } };
    const operands = AutoMovieMotionHumanGuard.take({
      start: "start",
      time: "lead",
      end: "set",
      holdEnd: "end",
      lead: "right",
      facing,
    });
    assert.equal(operands.length, 3);
    const footwork = operands[0]!;
    if (footwork.type !== "footwork") assert.fail(footwork.type);
    const steps = footwork.props.steps;
    assert.deepEqual(steps.map(({ side, leave, time }) => [side, leave, time]), [
      ["left", "start", "lead"],
      ["right", "lead", "set"],
    ]);
    for (const step of steps) {
      assert.equal(step.target.type, "proportional");
      if (step.target.type === "proportional") {
        assert.equal(step.target.toward, facing);
        assert.equal(step.target.axes, "stance");
      }
    }
    const add = operands[1]!;
    if (add.type !== "add") assert.fail(add.type);
    assert.ok(add.props.angles.neck !== undefined);
    assert.equal(add.props.start, "start");
    const turn = operands[2]!;
    if (turn.type !== "trunkTurn") assert.fail(turn.type);
    assert.equal(turn.props.start, "start");
    assert.equal(turn.props.end, "end");
    assert.equal(turn.props.righting, true);
    if (turn.props.by.type !== "yaw") assert.fail(turn.props.by.type);

    const opposite = AutoMovieMotionHumanGuard.take({
      start: "start",
      time: "lead",
      end: "set",
      holdEnd: "end",
      lead: "left",
      facing,
    });
    const oppositeTurn = opposite[2]!;
    if (oppositeTurn.type !== "trunkTurn") assert.fail(oppositeTurn.type);
    if (oppositeTurn.props.by.type !== "yaw") assert.fail(oppositeTurn.props.by.type);
    assert.notDeepEqual(oppositeTurn.props.by.degrees, turn.props.by.degrees);
    assert.deepEqual(
      AutoMovieMotionHumanGuard.take({
        start: "start",
        time: "lead",
        end: "set",
        holdEnd: "end",
        lead: "right",
        facing,
      }),
      operands,
    );
  });
});
