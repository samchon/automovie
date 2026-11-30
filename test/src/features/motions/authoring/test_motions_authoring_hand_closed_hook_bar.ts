import { AutoMovieArchetypeBasketballHoop } from "@automovie/archetypes";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { motionActionContext } from "../../internal/motionActionContext";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { MOTION_HUMAN_PEOPLE } from "../../internal/people/MOTION_HUMAN_PEOPLE";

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
  const bodies: (readonly [string, IAutoMovieMotionHumanBody])[] = [
    ...motionHumanBody.SWEEP.map(
      (name: motionHumanBody.Name): readonly [string, IAutoMovieMotionHumanBody] => [
        name,
        motionHumanBody(name),
      ],
    ),
    ["athlete", athlete()],
  ];
  for (const [name, body] of bodies) {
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

/*
 * A basketball player's build: a 1.93 m man at 11 % body fat, every other
 * body measure the survey's default for that stature and sex, as a
 * production casts one; the head is the average man's.
 */
function athlete(): IAutoMovieMotionHumanBody {
  const prepared: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(
      {
        body: { anatomy: { sex: "male", stature: 1930, bodyFatPercentage: 11 } },
        head: MOTION_HUMAN_PEOPLE["m-average"].params.head,
      },
      { mass: 92, id: "athlete" },
    );
  return AutoMovieMotionHumanBody.create(
    prepared.skeleton,
    prepared.profile,
    prepared.anthropometry,
  );
}
