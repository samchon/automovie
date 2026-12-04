import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { linearMotionClock } from "../../../../../test/src/features/internal/synthetic/linearMotionClock";
import { syntheticHumanPlan } from "../../../../../test/src/features/internal/synthetic/syntheticHumanPlan";
import { throwsError } from "../../../../../test/src/features/internal/throwsError";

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
  assert.deepEqual(
    calls,
    [
    "plan nod",
    "plan elbow",
],
    "planned when composed",
  );

  // 2. Writes by window.
  const both: IAutoMovieMotionHumanPosture = plan.posture(0.75);
  const late: IAutoMovieMotionHumanPosture = plan.posture(1.5);
  assert.ok(
    both.joints.neck?.[0] === 7.5 &&
    both.joints.leftLowerArm?.[0] === 7.5 &&
    late.joints.neck === undefined &&
    late.joints.leftLowerArm?.[0] === 15 &&
    late.root.y === 0.9,
    "each primitive writes inside its window",
  );

  // 3. Prepared on the placed performance.
  calls.length = 0;
  plan.prepare!();
  assert.deepEqual(
    calls,
    [
    "base",
    "ready nod",
    "ready elbow",
],
    "the base, then each primitive",
  );
  assert.deepEqual(
    plan.channels,
    [
    "head",
    "leftArm",
],
    "the claimed channels",
  );

  // 4. Refusals.
  assert.ok(
    throwsError((): IAutoMovieMotionHumanActionPlan => composeMotionHumanAction({
    base,
    clock: linearMotionClock(2, []),
    primitives: [
        primitive("a", "head", 0, 1, "neck"),
        primitive("b", "head", 0.5, 1.5, "neck"),
    ],
})) &&
    throwsError((): IAutoMovieMotionHumanActionPlan => composeMotionHumanAction({
        base,
        clock: linearMotionClock(2, []),
        primitives: [primitive("c", "head", 1, 3, "neck")],
    })),
    "a shared channel and an outside window are refused",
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
  assert.deepEqual(sampled, [], "sampled dependencies remain idle during composition");
  fixed.preparePosture!(["leftArm"])(0.75);
  const sample: IAutoMovieMotionHumanActionPlan.Read =
    varying.preparePosture!(["leftArm"]);
  sample(0.25);
  sample(0.75);
  sample(1.5);
  assert.deepEqual(
    demands,
    [["root"], ["leftArm"], ["head"], ["root"]],
    "fixed and sampled dependencies keep their declared demand",
  );
  assert.deepEqual(sampled, [0.75, 1.5], "sampled dependencies own the evaluated second");
}
