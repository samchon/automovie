import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { composeMotionHumanAction } from "../../../../../packages/motions/src/compose/internal/composeMotionHumanAction";
import { linearMotionClock } from "../../internal/synthetic/linearMotionClock";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";
import { throwsError } from "../../internal/throwsError";

/**
 * `composeMotionHumanAction` writes each primitive whose window holds a second
 * onto the base's posture in channel order, plans each once when the action is
 * composed (`prepare`, in writing order), and solves what each reads of other
 * performers when the composed plan is prepared (`ready`, after the base's own
 * `prepare`).
 *
 * A neck nod over 0 to 1 s and a left elbow bend over 0.5 to 2 s on a 2 s still
 * base.
 *
 * Scenarios:
 *
 * 1. Composing plans each primitive once, the head before the arm, and readies
 *    none.
 * 2. At 0.75 s both write; at 1.5 s only the elbow; a channel no primitive claims
 *    keeps the base.
 * 3. The plan's `prepare` solves the base first, then readies each primitive in
 *    writing order; the claimed channels are the plan's.
 * 4. Two primitives on one channel at once, and a window past the action, are
 *    refused.
 * 5. Fixed prerequisites preserve their declared channel, and a sampled
 *    prerequisite selects a known channel set only when its writer runs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names preparation order, active-window writes, support preservation, ready order, channel claims and two incompatible compositions.
 * @evidence contracts/development/testing.md#behavioral-verification Builds actions with two counted primitive callbacks and an in-memory base. Reads early and late postures and preparation events, then attempts overlapping and out-of-range writes.
 * @evidence contracts/development/testing.md#independent-expectations The input writers assign ten degrees per second, yielding 7.5 degrees while both are active and 15 degrees on the late elbow alone. Literal callback lists fix the head-before-arm and base-before-ready orders.
 */
export function test_motions_compose_human_action(): void {
  const calls: string[] = [];
  const base: IAutoMovieMotionHumanActionPlan = {
    ...syntheticHumanPlan({ duration: 2 }),
    prepare: (): IAutoMovieMotionHumanActionPlan => {
      calls.push("base");
      return base;
    },
  };
  function primitive(
    name: string,
    channel: "head" | "leftArm",
    from: number,
    to: number,
    bone: "neck" | "leftLowerArm",
  ): IAutoMovieMotionHumanPrimitive {
    const writer: IAutoMovieMotionHumanPrimitive = {
      channels: [channel],
      start: from,
      end: to,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        joints: { ...posture.joints, [bone]: [seconds * 10, 0, 0] },
      }),
      prepare: (): IAutoMovieMotionHumanPrimitive => {
        calls.push(`plan ${name}`);
        return writer;
      },
      ready: (): IAutoMovieMotionHumanPrimitive => {
        calls.push(`ready ${name}`);
        return writer;
      },
    };
    return writer;
  }
  // Given arm first: the composer writes in channel order.
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock: linearMotionClock(2, []),
    primitives: [
      primitive("elbow", "leftArm", 0.5, 2, "leftLowerArm"),
      primitive("nod", "head", 0, 1, "neck"),
    ],
  });

  // 1. Planned once, in writing order.
  TestValidator.equals("planned when composed", calls, [
    "plan nod",
    "plan elbow",
  ]);

  // 2. Writes by window.
  const both: IAutoMovieMotionHumanPosture = plan.posture(0.75);
  const late: IAutoMovieMotionHumanPosture = plan.posture(1.5);
  TestValidator.predicate(
    "each primitive writes inside its window",
    both.joints.neck?.[0] === 7.5 &&
      both.joints.leftLowerArm?.[0] === 7.5 &&
      late.joints.neck === undefined &&
      late.joints.leftLowerArm?.[0] === 15 &&
      late.root.y === 0.9,
  );

  // 3. Prepared on the placed performance.
  calls.length = 0;
  plan.prepare!();
  TestValidator.equals("the base, then each primitive", calls, [
    "base",
    "ready nod",
    "ready elbow",
  ]);
  TestValidator.equals("the claimed channels", plan.channels, [
    "head",
    "leftArm",
  ]);

  // 4. Refusals.
  TestValidator.predicate(
    "a shared channel and an outside window are refused",
    throwsError(
      (): IAutoMovieMotionHumanActionPlan =>
        composeMotionHumanAction({
          base,
          clock: linearMotionClock(2, []),
          primitives: [
            primitive("a", "head", 0, 1, "neck"),
            primitive("b", "head", 0.5, 1.5, "neck"),
          ],
        }),
    ) &&
      throwsError(
        (): IAutoMovieMotionHumanActionPlan =>
          composeMotionHumanAction({
            base,
            clock: linearMotionClock(2, []),
            primitives: [primitive("c", "head", 1, 3, "neck")],
          }),
      ),
  );

  const demands: (readonly AutoMovieMotionHumanChannel[] | undefined)[] = [];
  const counted: IAutoMovieMotionHumanActionPlan = {
    ...base,
    preparePosture: (channels) => (seconds) => {
      demands.push(channels);
      return base.posture(seconds);
    },
  };
  const sampled: number[] = [];
  function read(
    reads: NonNullable<IAutoMovieMotionHumanPrimitive["reads"]>,
  ): IAutoMovieMotionHumanActionPlan {
    return composeMotionHumanAction({
      base: counted,
      clock: linearMotionClock(2, []),
      primitives: [
        { ...primitive("elbow", "leftArm", 0.5, 2, "leftLowerArm"), reads },
      ],
    });
  }
  const fixed: IAutoMovieMotionHumanActionPlan = read(["root"]);
  const varying: IAutoMovieMotionHumanActionPlan = read({
    type: "sampled",
    options: [["root"], ["head"]],
    select: (second: number): number => {
      sampled.push(second);
      return second < 1 ? 1 : 0;
    },
  });
  TestValidator.equals(
    "sampled dependencies remain idle during composition",
    sampled,
    [],
  );
  fixed.preparePosture!(["leftArm"])(0.75);
  const sample: IAutoMovieMotionHumanActionPlan.Read =
    varying.preparePosture!(["leftArm"]);
  sample(0.25);
  sample(0.75);
  sample(1.5);
  TestValidator.equals(
    "fixed and sampled dependencies keep their declared demand",
    demands,
    [["root"], ["leftArm"], ["head"], ["root"]],
  );
  TestValidator.equals(
    "sampled dependencies own the evaluated second",
    sampled,
    [0.75, 1.5],
  );
}
