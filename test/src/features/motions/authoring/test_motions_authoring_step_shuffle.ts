import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanStep } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanStep";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A fighting-stance step (`AutoMovieMotionHumanStep.shuffle`) moves each foot
 * from where the entry stood it to the same place moved by the travel, on
 * minimum-jerk progress over its own window, the root following the mean of
 * the two ankles.
 *
 * Scenarios, on the standing body, phases `lift` 0.2 s, `follow` 0.2 s and
 * `rest` 0.2 s:
 *
 * 1. Travelling 0.3 m ahead, the left first over `[lift, follow]` and the
 *    right stepping over `[follow, rest]`: each ankle stands exactly at its
 *    entry place before its window and at the entry place plus the travel
 *    from its landing to the end; at the middle of the left's window the
 *    minimum-jerk progress is 1/2, so the ankle is half way along and raised
 *    by exactly `step.clearance` (the parabola 4c·s(1−s) at s = 1/2).
 * 2. The root has moved by half the travel once the left has landed, and by
 *    the whole travel at the end.
 * 3. The plants are each foot's windows on the floor as shares of the act
 *    (none of zero length), the event `step1` closes the step, and the part
 *    reports `step.clearance`.
 * 8. A foot the entry leaves in the air lands first at the other foot's
 *    height, bears nothing before it lands, and a step that only lands it
 *    (no travel) is accepted.
 * 4. Two steps (`count` 2) of 0.3 s on phases of four 0.15 s phases: the
 *    second repeats the first one span later, so each ankle ends twice the
 *    travel ahead and `step2` closes the act.
 * 5. A turn of 30 degrees per step turns the root's heading by exactly 30
 *    degrees at the end.
 * 6. Refusals: no travel, turn or lead change (axis `travel`); a trailing
 *    step that lifts before the first lands (axis `follow.from`); steps that
 *    outlast the phases (axis `count`); a pivot that travels (axis `pivot`).
 * 7. The same props twice give the same samples.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the windows, the root, the plants, the repetition, the turn and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the shuffle's part on the entry base and samples the act's posture at the window boundaries and the window's middle.
 * @evidence contracts/development/testing.md#independent-expectations Each expected place is the entry ankle plus the travel times the minimum-jerk share, the rise the parabola's peak at half progress.
 */
export async function test_motions_authoring_step_shuffle(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<"lift" | "follow" | "rest" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "lift", length: 0.2, event: false },
        { name: "follow", length: 0.2, event: false },
        { name: "rest", length: 0.2, event: false },
      ],
    });
  const travel: IAutoMovieVector3 = { x: 0, y: 0, z: 0.3 };
  const props: IAutoMovieMotionHumanStep.IShuffle<"lift" | "follow" | "rest" | "start" | "end"> = {
    phases,
    travel,
    first: "left",
    from: "lift",
    to: "follow",
    follow: { type: "step", from: "follow", to: "rest" },
  };
  function compose(part: IAutoMovieMotionHumanAuthoring.IPart): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [part],
    });
  }
  const part: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanStep.shuffle(context, props);
  const plan: IAutoMovieMotionHumanActionPlan = compose(part);
  const entry = context.entry;
  const ankle = (side: "left" | "right", seconds: number): IAutoMovieVector3 =>
    plan.posture(seconds).limbs[`${side}Leg`]!.point;
  const clearance: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.clearance",
  }).value;
  const lift: number = phases.at("lift");
  const follow: number = phases.at("follow");
  const rest: number = phases.at("rest");
  const end: number = phases.duration;
  const moved = (side: "left" | "right"): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(entry.feet[side].ankle, travel);
  // Closed-form placements: exact up to binary64 rounding of the arc.
  TestValidator.predicate(
    "each ankle stands at its entry place before its window and moved after it",
    vclose(ankle("left", lift), entry.feet.left.ankle, 1e-9) &&
      vclose(ankle("left", follow), moved("left"), 1e-9) &&
      vclose(ankle("left", end), moved("left"), 1e-9) &&
      vclose(ankle("right", follow), entry.feet.right.ankle, 1e-9) &&
      vclose(ankle("right", rest), moved("right"), 1e-9),
  );
  const middle: IAutoMovieVector3 = ankle("left", (lift + follow) / 2);
  TestValidator.predicate(
    "half way through its window the ankle is half way along and raised by the clearance",
    vclose(
      middle,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(entry.feet.left.ankle, AutoMovieEngineVector3.scale(travel, 0.5)),
        { x: 0, y: clearance, z: 0 },
      ),
      1e-9,
    ),
  );
  TestValidator.predicate(
    "the root follows the mean of the two ankles",
    vclose(
      plan.posture(follow).root,
      AutoMovieEngineVector3.add(entry.posture.root, AutoMovieEngineVector3.scale(travel, 0.5)),
      1e-9,
    ) &&
      vclose(plan.posture(end).root, AutoMovieEngineVector3.add(entry.posture.root, travel), 1e-9),
  );
  const windows = (foot: "leftFoot" | "rightFoot"): (readonly [number, number])[] =>
    part.contacts!
      .filter((c: IAutoMovieMotionHumanContactWindow): boolean => c.part === foot)
      .map((c: IAutoMovieMotionHumanContactWindow): readonly [number, number] => [c.from, c.to]);
  const same = (
    actual: readonly (readonly [number, number])[],
    expected: readonly (readonly [number, number])[],
  ): boolean =>
    actual.length === expected.length &&
    actual.every(
      ([a, b], i: number): boolean =>
        nclose(a, expected[i]![0], 1e-12) && nclose(b, expected[i]![1], 1e-12),
    );
  TestValidator.predicate(
    "the plants are each foot's windows on the floor, the step closes with step1, and the clearance is reported",
    // The left lifts at the act's start, so it bears nothing before.
    lift === 0 &&
      same(windows("leftFoot"), [[follow / end, 1]]) &&
      same(windows("rightFoot"), [[0, follow / end], [rest / end, 1]]) &&
      part.events.length === 1 &&
      part.events[0]!.name === "step1" &&
      nclose(part.events[0]!.share, rest / end, 1e-12) &&
      part.defaults.some((use) => use.key === "step.clearance"),
  );

  // Two steps of 0.3 s each on 0.6 s phases: the second repeats the first one
  // span later.
  const halves: IAutoMovieMotionHumanPhases<"a" | "b" | "c" | "d" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "a", length: 0.15, event: false },
        { name: "b", length: 0.15, event: false },
        { name: "c", length: 0.15, event: false },
        { name: "d", length: 0.15, event: false },
      ],
    });
  const repeated: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanStep.shuffle(context, {
    phases: halves,
    travel,
    first: "left",
    from: "a",
    to: "b",
    follow: { type: "step", from: "b", to: "c" },
    count: 2,
  });
  const repeatedPlan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(context, {
    phases: halves,
    base: AutoMovieMotionHumanBase.entered(context, { phases: halves }),
    parts: [repeated],
  });
  const twiceAhead = (side: "left" | "right"): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(entry.feet[side].ankle, AutoMovieEngineVector3.scale(travel, 2));
  TestValidator.predicate(
    "two steps end twice the travel ahead and step2 closes the act",
    vclose(repeatedPlan.posture(halves.duration).limbs.leftLeg!.point, twiceAhead("left"), 1e-9) &&
      vclose(repeatedPlan.posture(halves.duration).limbs.rightLeg!.point, twiceAhead("right"), 1e-9) &&
      repeated.events.map((e) => e.name).join(",") === "step1,step2" &&
      nclose(repeated.events[1]!.share, 1, 1e-12),
  );

  const turned: IAutoMovieMotionHumanActionPlan = compose(
    AutoMovieMotionHumanStep.shuffle(context, { ...props, turn: 30 }),
  );
  TestValidator.predicate(
    "a turn of 30 degrees turns the root's heading by 30 degrees",
    nclose(turned.posture(end).yaw, entry.posture.yaw + 30, 1e-9),
  );

  const refused = (task: () => unknown, axis: string): boolean => {
    try {
      task();
      return false;
    } catch (error) {
      return (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis
      );
    }
  };
  TestValidator.predicate(
    "refusals name their axes",
    refused(
      () => AutoMovieMotionHumanStep.shuffle(context, { ...props, travel: { x: 0, y: 0.2, z: 0 } }),
      "travel",
    ) &&
      refused(
        () =>
          AutoMovieMotionHumanStep.shuffle(context, {
            ...props,
            follow: { type: "step", from: "lift", to: "rest" },
          }),
        "follow.from",
      ) &&
      refused(() => AutoMovieMotionHumanStep.shuffle(context, { ...props, count: 3 }), "count") &&
      refused(() => AutoMovieMotionHumanStep.shuffle(context, { ...props, pivot: "right" }), "pivot"),
  );

  // The left foot left 0.1 m in the air by an interrupted step.
  const raised: IAutoMovieMotionHumanActionContext<object> = {
    ...context,
    entry: {
      ...entry,
      feet: {
        ...entry.feet,
        left: {
          ...entry.feet.left,
          ankle: { ...entry.feet.left.ankle, y: entry.feet.left.ankle.y + 0.1 },
          planted: false,
        },
      },
    },
  };
  const landing: IAutoMovieMotionHumanAuthoring.IPart = AutoMovieMotionHumanStep.shuffle(raised, {
    phases,
    travel: { x: 0, y: 0, z: 0 },
    from: "lift",
    to: "follow",
  });
  const landed: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanAuthoring.act(raised, {
    phases,
    base: AutoMovieMotionHumanBase.entered(raised, { phases }),
    parts: [landing],
  });
  TestValidator.predicate(
    "an airborne entry foot lands first at the bearing foot's height and bears nothing before",
    nclose(landed.posture(follow).limbs.leftLeg!.point.y, entry.feet.right.ankle.y, 1e-9) &&
      landing.contacts!.every(
        (c: IAutoMovieMotionHumanContactWindow): boolean => c.part !== "leftFoot" || c.from > 0,
      ),
  );

  const again: IAutoMovieMotionHumanActionPlan = compose(AutoMovieMotionHumanStep.shuffle(context, props));
  const seconds: number[] = [0, lift, (lift + follow) / 2, follow, rest, end];
  TestValidator.predicate(
    "the same props give the same samples",
    seconds.every(
      (t: number): boolean =>
        JSON.stringify(plan.posture(t).limbs) === JSON.stringify(again.posture(t).limbs) &&
        JSON.stringify(plan.posture(t).root) === JSON.stringify(again.posture(t).root),
    ),
  );
}
