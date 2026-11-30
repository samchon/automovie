import { AutoMovieArchetypeBasketballHoop } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A hook grip wraps a thin round bar: the hoop's rim, the canonical hang.
 *
 * Scenarios, on the m-average and f-small bodies and a stock basketball hoop
 * whose rim metal is about 18 mm across:
 *
 * 1. `AutoMovieMotionHumanGrip.at` in a hook grip on each of the rim's three
 *    bars (`rim`, `rimLeft`, `rimRight`) with each hand resolves without a
 *    refusal.
 * 2. Every closing digit ends on or outside the bar: each gap is at least 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bar, the grip kind, both hands and bodies and the gap identity.
 * @evidence contracts/development/testing.md#behavioral-verification Resolves the public grip owner on a stock archetype's affordances.
 * @evidence contracts/development/testing.md#independent-expectations A hook grip hangs from bars far thinner than the hand's span, so a closure that ends inside the bar is a defect, not a grasp the hand cannot take.
 */
export async function test_motions_authoring_hand_closed_hook_bar(): Promise<void> {
  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const hoop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "hoop",
      AutoMovieArchetypeBasketballHoop.create(),
      { at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
    );
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { props: [hoop] },
    );
    for (const site of ["rim", "rimLeft", "rimRight"] as const)
      for (const side of ["left", "right"] as const) {
        let held: IAutoMovieMotionHumanGrip.IHeld | undefined;
        const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
          AutoMovieMotionHumanRefusal,
          (): void => {
            held = AutoMovieMotionHumanGrip.at(context, {
              target: { type: "site", entity: "hoop", site },
              side,
              grip: "hook",
              seconds: 0,
            });
          },
        );
        TestValidator.equals(
          `${name} ${side} hand hooks ${site} without a refusal`,
          refused === null ? null : `${refused.kind}:${refused.axis}: ${refused.reason}`,
          null,
        );
        TestValidator.predicate(
          `${name} ${side} hand on ${site}: every closing digit ends on or outside the bar`,
          held !== undefined &&
            Object.values(held.closure.gaps).every(
              (gap: number | undefined): boolean => (gap ?? 0) >= 0,
            ),
        );
      }
  }
}
