import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanRefusal,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanOperate,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/** The channels the hold writes over the walk. */
const OWN: readonly AutoMovieMotionHumanChannel[] = [
  "leftArm",
  "rightArm",
  "leftHand",
  "rightHand",
];

/** The refusal a call throws, or null. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}

/**
 * Holding a walking implement's two handles over a walk
 * (`AutoMovieMotionHumanOperate.holdHandles`): each hand grips its handle over
 * the first `transition` seconds, holds it, and lets go over the last.
 *
 * An average man stands at the origin facing +Z; a carton with side handles
 * stands 0.45 m ahead at 0.8 m, its handles standing in for the implement's,
 * and a carrier holds the entry posture as a walk would hold its own.
 *
 * Scenarios:
 *
 * 1. Held for 3 s with 0.5 s transitions, the plan lasts 3 s, with
 *    `handlesOn` at 0.5 s (share 1/6) and `handlesOff` at 2.5 s (share 5/6).
 * 2. Each hand has one grip window on the carton from `handlesOn` to
 *    `handlesOff`, and the arms and hands are the plan's own channels while
 *    the root and the legs stay the carrier's.
 * 3. Planned twice, the samples agree.
 * 4. A transition of 0, one of half the duration, and no carrier are each
 *    refused on their axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the hold's timing, its grip windows, the overlay's channels, determinism and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the published law on a fixture body over a still carrier before a stock carton with handles.
 * @evidence contracts/development/testing.md#independent-expectations 0.5 s transitions in 3 s put the hold at shares 1/6 to 5/6; the grip windows are the phases' instants over the duration.
 */
export async function test_motions_lexicon_hold_handles(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: 0.8, z: 0.45 }, yaw: 0 },
  );
  const law: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHoldHandles> =
    AutoMovieMotionHumanOperate.holdHandles;
  const params: IAutoMovieMotionHumanHoldHandles = {
    on: "carton",
    left: "left",
    right: "right",
    duration: 3,
    transition: 0.5,
  };
  const context = (
    given: IAutoMovieMotionHumanHoldHandles,
    carried: boolean = true,
  ): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHoldHandles> => {
    const placed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHoldHandles> =
      motionActionContext(body, given, { props: [carton] });
    return carried
      ? {
          ...placed,
          carrier: {
            name: "walk",
            posture: (): IAutoMovieMotionHumanPosture => placed.entry.posture,
          },
        }
      : placed;
  };
  const plan: IAutoMovieMotionHumanActionPlan = law.plan(context(params));

  // 1. Timing.
  const at = (name: string): number =>
    plan.events.find((e: IAutoMovieMotionEvent): boolean => e.name === name)
      ?.share ?? Number.NaN;
  TestValidator.predicate(
    "the hands take the handles by 0.5 s and let go from 2.5 s",
    nclose(plan.duration, 3, 1e-12) &&
      nclose(at("handlesOn"), 1 / 6, 1e-12) &&
      nclose(at("handlesOff"), 5 / 6, 1e-12),
  );

  // 2. Grip windows and channels.
  const grips: readonly IAutoMovieMotionHumanContactWindow[] =
    plan.contacts.filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean =>
        w.kind === "grip" && w.support?.kind === "prop",
    );
  TestValidator.predicate(
    "each hand grips the carton from handlesOn to handlesOff",
    (["leftHand", "rightHand"] as const).every((part): boolean => {
      const window: IAutoMovieMotionHumanContactWindow | undefined =
        grips.find((w: IAutoMovieMotionHumanContactWindow): boolean =>
          w.part === part,
        );
      return (
        window !== undefined &&
        nclose(window.from, 1 / 6, 1e-12) &&
        nclose(window.to, 5 / 6, 1e-12)
      );
    }),
  );
  TestValidator.predicate(
    "the arms and hands are the overlay's, the root and legs the carrier's",
    OWN.every((c: AutoMovieMotionHumanChannel): boolean =>
      (plan.channels ?? []).includes(c),
    ) && !(plan.channels ?? []).includes("root"),
  );

  // 3. Determinism.
  const again: IAutoMovieMotionHumanActionPlan = law.plan(context(params));
  const times: number[] = [0, 0.25, 0.5, 1.5, 2.5, 2.75, 3];
  TestValidator.predicate(
    "planned twice, the samples agree",
    JSON.stringify(times.map((t: number) => plan.posture(t))) ===
      JSON.stringify(times.map((t: number) => again.posture(t))),
  );

  // 4. Refusals.
  TestValidator.predicate(
    "no transition, no hold and no walk are refused on their axes",
    refusal(() => law.plan(context({ ...params, transition: 0 })))?.axis ===
      "transition" &&
      refusal(() => law.plan(context({ ...params, transition: 1.5 })))
        ?.axis === "transition" &&
      refusal(() => law.plan(context(params, false)))?.axis === "carrier",
  );
}
