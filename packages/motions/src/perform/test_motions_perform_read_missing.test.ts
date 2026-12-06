import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";

/**
 * Missing subjects are refused at the boundary that needs them.
 *
 * Scenarios:
 *
 * 1. Pose and prop readers bind an unknown id and refuse at any film second.
 * 2. The immediate prop state reader refuses the same id while binding it.
 * 3. Binding a prop from an action parameter uses that parameter's axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the performer and prop refusal kinds, axes, alternatives, and the distinction between binding and sampling.
 * @evidence contracts/development/testing.md#behavioral-verification Binds public display readers by id, samples them at two seconds, then exercises the immediate state binder and the authored template's named prop binder.
 * @evidence contracts/development/testing.md#independent-expectations Ghost is a missing performer with alternatives a and b. Cup is a missing prop with alternative mug. The explicitly named target.subject parameter supplies the action refusal's axis and that performance has no props to offer.
 */
export async function test_motions_perform_read_missing(): Promise<void> {
  const a: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body: await humanFixtureBody("m-average"),
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const performers: IAutoMovieMotionHumanPerformer[] = [
    a,
    { ...a, subject: "b" },
  ];
  const mug: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "mug",
    { affordances: [] },
    { type: "floor", at: { x: 0, y: 0, z: 1 }, yaw: 0 },
  );
  const display: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "read-missing",
      performers,
      props: [mug],
      composition: AutoMovieMotionHumanChain.subject("a").node,
    });
  const pose: ReturnType<typeof display.pose> = display.pose("ghost");
  const prop: ReturnType<typeof display.prop> = display.prop("cup");
  for (const seconds of [0, 2]) {
    expectRefusal(
      `missing performer at ${seconds} s`,
      () => pose(seconds),
      "participant",
      "performer",
      "ghost",
      ["a", "b"],
    );
    expectRefusal(
      `missing prop at ${seconds} s`,
      () => prop(seconds),
      "affordance",
      "prop",
      "cup",
      ["mug"],
    );
  }
  expectRefusal(
    "missing prop state at binding",
    () => display.state("cup"),
    "affordance",
    "prop",
    "cup",
    ["mug"],
  );
  const chain: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    "a",
  ).play({
    name: "inspect",
    params: { "target.subject": "cup" },
    template: bindTarget,
  });
  expectRefusal(
    "the authored target parameter supplies the axis at binding",
    () =>
      new AutoMovieMotionHumanPerformance({
        seed: "read-missing",
        performers,
        composition: chain.node,
      }),
    "affordance",
    "target.subject",
    "cup",
    [],
  );
}

/** Bind the authored prop without sampling a frame. */
function bindTarget(
  context: IAutoMovieMotionHumanActionContext<{ "target.subject": string }>,
): IAutoMovieMotionHumanPrepared {
  context.prop(context.params["target.subject"]);
  throw new Error("Binding an undeclared prop must refuse");
}

/** Compare the typed refusal raised by binding or sampling. */
function expectRefusal(
  label: string,
  read: () => unknown,
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
  value: string,
  alternatives: string[],
): void {
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    read,
  );
  TestValidator.equals(
    label,
    [error?.kind, error?.axis, error?.value, error?.feasible],
    [kind, axis, value, { kind: "alternatives", values: alternatives }],
  );
}
