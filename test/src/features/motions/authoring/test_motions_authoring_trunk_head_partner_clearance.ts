import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanTrunk,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * Refuse a head contact that can reach its point only with intersecting heads.
 *
 * Scenarios:
 *
 * 1. Two stationary partners have coincident foreheads. The actor's trunk
 *    and head joints are locked. The point's miss is zero, and the head
 *    shapes occupy the same volume. The contact is refused on its overlap.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes exact goal position from clearance at that goal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Trunk.head command with two stationary in-memory body placements.
 * @evidence contracts/development/testing.md#independent-expectations The shared posture and body give identical forehead points and head colliders, with no joint motion available.
 */
export async function test_motions_authoring_trunk_head_partner_clearance(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const bounds: IAutoMovieMotionHumanLimits.IRange = { minimum: 0, maximum: 0 };
  const locked: IAutoMovieMotionHumanLimits.IJoint = {
    flexion: bounds,
    abduction: bounds,
    twist: bounds,
  };
  const rigid = AutoMovieMotionHumanBody.narrow(body, {
    spine: locked,
    chest: locked,
    upperChest: locked,
    neck: locked,
    head: locked,
  });
  const initial = motionActionContext(body, {}).entry.posture;
  const rest: readonly [number, number, number] = [0, 0, 0];
  const posture: IAutoMovieMotionHumanPosture = {
    ...initial,
    joints: {
      ...initial.joints,
      spine: rest,
      chest: rest,
      upperChest: rest,
      neck: rest,
      head: rest,
    },
  };
  const context = motionActionContext(rigid, {}, {
    posture,
    partners: [{
      subject: "partner",
      body: rigid,
      plan: { end: 2, events: [], contacts: [], posture: () => posture },
    }],
  });
  const phases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.4,
    hold: 0.4,
    release: 0.4,
  });
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanTrunk.head(context, {
      phases,
      start: "start",
      time: "contact",
      holdEnd: "release",
      end: "end",
      goal: {
        effector: { type: "head", point: "forehead" },
        target: { type: "site", entity: "partner", site: "forehead" },
        align: "contact",
      },
    }),
  );
  TestValidator.predicate(
    "the exact forehead point is refused on the head-pair overlap",
    refused?.kind === "reach" &&
      refused.axis === "goal.target" &&
      typeof refused.value === "number" &&
      refused.value > AutoMovieEngineFilmTolerance.SELF &&
      refused.message.includes("the head colliders still overlap"),
  );
}
