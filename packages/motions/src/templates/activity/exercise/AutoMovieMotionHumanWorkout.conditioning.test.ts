import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeJumpRope } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanConditioning,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject, AutoMovieMotionHumanWorkout } from "../../../index";
import { prepareReadPreparedScalar } from "../../../internal/prepared-track-sampling/prepareReadPreparedScalar";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

describe("conditioning", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rope = requireArchetypeFixture(AutoMovieArchetypeJumpRope.create({ swing: { separation: 0.52, reach: 0.99 } }));
  const placed = AutoMovieMotionHumanObject.prop("rope", rope, { at: { x: 0, y: 1.005, z: 0.12 }, yaw: 0, fixed: true });
  const turns: IAutoMovieMotionHumanConditioning.IRope = {
    count: 2, period: 0.60, flight: 0.26, enter: 0.7,
    prop: "rope", rotation: "ropeTurn", leftGrip: "leftGrip", rightGrip: "rightGrip", cord: "cordTop",
  };

  /**
   * Alternate one-foot contacts in a skip and match both-foot flight to real cable travel.
   *
   * Scenarios:
   * 1. The first A-skip lands on the opposite foot, and the second reverses it.
   * 2. Two cable crossings split their flight intervals and turn the physical crank once per hop.
   * 3. A period that leaves no grounded recovery refuses before a fit.
   */
  test("A-skips change the landing foot and the rope reaches bottom in flight", (): void => {
    const skip: IAutoMovieMotionHumanConditioning.ISkip = {
      count: 2, lead: "right", dip: 30, knee: [75, 80], arms: [40, -20, 85],
      timing: { drive: 0.18, push: 0.12, flight: 0.17, absorb: 0.12, return: 0.17 },
    };
    const seconds = (plan: IAutoMovieMotionHumanPrepared, name: string): number =>
      plan.events.find((cue) => cue.name === name)!.time;
    const plan: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanWorkout.aSkip(motionActionContext(body, skip)));
    for (const [n, side] of [[1, "leftFoot"], [2, "rightFoot"]] as const) {
      const at: number = seconds(plan, `landed${n}`);
      assert.ok(nclose(at - seconds(plan, `takeoff${n}`), skip.timing.flight, 1e-12));
      assert.deepEqual(plan.contacts.filter(({ start }) => nclose(start * plan.end, at, 1e-12)).map(({ part }) => part), [side]);
    }
    const context = motionActionContext(body, turns, { props: [placed] });
    const doing: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanWorkout.jumpRope(context));
    const drive = doing.drives.find(({ prop }) => prop === "rope")!;
    const travel = prepareReadPreparedScalar(drive.travel);
    for (const n of [1, 2]) {
      const takeoff: number = seconds(doing, `takeoff${n}`);
      const landing: number = seconds(doing, `landed${n}`);
      const under: number = seconds(doing, `ropeUnder${n}`);
      assert.ok(nclose(under - takeoff, landing - under, 1e-12));
      assert.ok(nclose(travel(under), (2 * n - 1) * 180, 1e-8));
      assert.ok(doing.contacts.filter(({ part }) => part.endsWith("Foot"))
        .every(({ start, end }) => under < start * doing.end || end * doing.end < under));
    }
    assert.equal(readMotionFinding(
      AutoMovieMotionHumanWorkout.jumpRope({ ...context, params: { ...turns, period: turns.flight } }),
    ).axis, "period");
  });

  /**
   * Take both handles in side order before the rope turns.
   *
   * Scenarios:
   * 1. Two undeclared handles report the left handle before the right one.
   * 2. A refused left handle keeps the feet and neither hand. A refused right
   *    handle also keeps the left hand. Neither turns the rope.
   */
  test("Take both jump rope handles in side order before turning the rope", (): void => {
    const jump = (grips: Pick<IAutoMovieMotionHumanConditioning.IRope, "leftGrip" | "rightGrip">):
      ReturnType<typeof AutoMovieMotionHumanWorkout.jumpRope> =>
      AutoMovieMotionHumanWorkout.jumpRope(motionActionContext(body, { ...turns, ...grips }, { props: [placed] }));
    const findings = (result: ReturnType<typeof jump>): readonly (readonly unknown[])[] =>
      result.success ? [] : result.errors.map(({ kind, axis, value }) => [kind, axis, value]);
    assert.deepEqual(findings(jump({ leftGrip: "leftMissing", rightGrip: "rightMissing" })), [
      ["reach", "affordance", "leftMissing"],
      ["reach", "affordance", "rightMissing"],
    ]);
    for (const [missing, grips, held] of [
      ["leftMissing", { leftGrip: "leftMissing", rightGrip: turns.rightGrip }, []],
      ["rightMissing", { leftGrip: turns.leftGrip, rightGrip: "rightMissing" }, ["leftHand"]],
    ] as const) {
      const refused = jump(grips);
      assert.deepEqual(findings(refused), [["reach", "affordance", missing]]);
      assert.ok(refused.value !== null, `a refused ${missing} handle keeps the playable prefix`);
      assert.deepEqual(refused.value.contacts.filter(({ kind }) => kind === "grip").map(({ part }) => part), held);
      assert.ok(refused.value.contacts.some(({ part }) => part === "leftFoot"));
      assert.ok(refused.value.contacts.some(({ part }) => part === "rightFoot"));
      assert.deepEqual(refused.value.drives, []);
    }
  });
});
