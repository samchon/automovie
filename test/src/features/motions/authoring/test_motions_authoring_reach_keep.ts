import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuditSkin } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditSkin";
import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanClearance } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * An arm's `keep` holds its whole trajectory out of a kept partner: the
 * planner lays the partner's segments on every goal it plans and keeps the
 * arm the kept clearance out of them, past them by no more than the skin its
 * trajectory admits (`AutoMovieMotionHumanAuditSkin.BUILT`).
 *
 * A right hand reaches a point half a metre ahead of the shoulder and a hand
 * span below it, while a second standing performer stands 0.3 m to the right
 * of the shoulder and 0.3 m ahead, in the arm's straight path:
 *
 * 1. Without `keep`, the arm passes through the partner: its least distance
 *    over the act is below 0.
 * 2. With `keep` on the partner and a clearance of 0.05 m, the arm's least
 *    distance to the partner, sampled at 30 Hz over the whole act, is at least
 *    the clearance less the admitted skin, less the probes' spacing (`PROBE`).
 * 3. The kept arm still arrives: its palm at the contact lies within 2 cm of
 *    the plain arm's (the planner's 1 cm on each), so the keep changes the
 *    route, not the reach.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the crossing without keep, the clearance with it and the unchanged arrival.
 * @evidence contracts/development/testing.md#behavioral-verification Plans both arms through Reach.arm and Authoring.act and measures the planned postures with Clearance.query.
 * @evidence contracts/development/testing.md#independent-expectations The bound is the stated clearance less the audit's skin, read from their owners, not a recorded distance.
 */
export async function test_motions_authoring_reach_keep(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const shoulder: IAutoMovieVector3 = poseBones(
    body,
    motionActionContext(body, {}, { posture: rest }).entry.pose,
  ).get("rightUpperArm")!.worldPosition;
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: shoulder.x, y: shoulder.y - 0.15, z: shoulder.z + 0.5 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: rest,
      partners: [
        {
          subject: "b",
          body,
          plan: syntheticHumanPlan({
            duration: 2,
            posture: stand.posture(
              body,
              { x: shoulder.x - 0.3, y: 0, z: 0.3 },
              0,
            ),
          }),
        },
      ],
    },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.8, hold: 0.4 },
  );
  const arm: IAutoMovieMotionHumanReach.IArm<string> = {
    phases,
    side: "right",
    stages: [
      {
        type: "goal",
        goal: { effector: { type: "hand", side: "right" }, target },
        at: "contact",
        until: "end",
      },
    ],
    from: "start",
  };
  function planned(
    props: IAutoMovieMotionHumanReach.IArm<string>,
  ): IAutoMovieMotionHumanActionPlan {
    return AutoMovieMotionHumanAuthoring.act(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanReach.arm(context, props)],
    });
  }
  function least(plan: IAutoMovieMotionHumanActionPlan): number {
    let out: number = Infinity;
    const frames: number = Math.round(phases.duration * 30);
    for (let k: number = 0; k <= frames; ++k) {
      const seconds: number = (k * phases.duration) / frames;
      for (const distance of AutoMovieMotionHumanClearance.query(context, {
        parts: ARM,
        subjects: [{ type: "performer", subject: "b" }],
        posture: plan.posture(seconds),
        seconds,
      }))
        out = Math.min(out, distance.distance);
    }
    return out;
  }
  const plain: IAutoMovieMotionHumanActionPlan = planned(arm);
  const kept: IAutoMovieMotionHumanActionPlan = planned({
    ...arm,
    keep: { subjects: [{ type: "performer", subject: "b" }], clearance: CLEARANCE },
  });
  TestValidator.predicate(
    "without keep the arm passes through the partner",
    least(plain) < 0,
  );
  TestValidator.predicate(
    "with keep the arm stays the clearance out of the partner, less the admitted skin",
    least(kept) >= CLEARANCE - AutoMovieMotionHumanAuditSkin.BUILT - PROBE,
  );
  const contact: number = phases.at("contact");
  const palm = (plan: IAutoMovieMotionHumanActionPlan): IAutoMovieVector3 =>
    HumanHand.frame(
      body,
      poseBones(body, resolveHumanPosture(body, plan.posture(contact))),
      "right",
      "palm",
      "relaxed",
    ).point;
  TestValidator.predicate(
    "the kept arm's palm arrives where the plain arm's does at the contact",
    AutoMovieEngineVector3.distance(palm(plain), palm(kept)) < ARRIVAL,
  );
}

/*
 * How near two arrivals at one goal lie, metres: the 1 cm the planner holds a
 * goal to, twice, one per plan.
 */
const ARRIVAL: number = 0.02;

/*
 * The arm's bones measured against the partner.
 */
const ARM: readonly AutoMovieHumanoidBone[] = [
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
];

/*
 * The kept clearance, metres.
 */
const CLEARANCE: number = 0.05;

/*
 * How much nearer the exact convex distance may read than the planner's
 * probes, metres: the planner reads the arm by surface probes, so the exact
 * distance between two probes may lie up to their sag nearer, under 5 mm on
 * the arm's capsules.
 */
const PROBE: number = 0.005;
