import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanClearance } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanReach";
import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { prepareFrameRead } from "../../../../../packages/motions/src/internal/hand-placement/human-hand/prepareFrameRead";

/**
 * An arm's `keep` holds its whole trajectory out of a kept partner: the
 * planner lays the partner's segments on every goal it plans and keeps the
 * arm the kept clearance out of them, past them by no more than the skin its
 * trajectory admits (`AutoMovieEngineFilmTolerance.SELF`).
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
  const stand = prepareStandPosture(body);
  const rest = stand({ x: 0, y: 0, z: 0 }, 0);
  const restPose = motionActionContext(body, {}, { posture: rest }).entry.pose;
  const shoulder = body.poseResolution.prepareBones(["rightUpperArm"])
    .map(restPose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const partner = stand({ x: shoulder.x - 0.3, y: 0, z: 0.3 }, 0);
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
          plan: { end: 2, events: [], contacts: [], posture: () => partner },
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
        start: "contact",
        end: "end",
      },
    ],
    start: "start",
  };
  type ReadPosture = (time: number) => IAutoMovieMotionHumanPosture;
  function planned(
    props: IAutoMovieMotionHumanReach.IArm<string>,
  ): ReadPosture {
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [AutoMovieMotionHumanReach.arm(context, props)],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time) => read(time, [], undefined, rest);
  }
  const query = AutoMovieMotionHumanClearance.prepareQuery(context, {
    parts: ARM,
    subjects: [{ type: "performer", subject: "b" }],
  });
  function least(plan: ReadPosture): number {
    let out: number = Infinity;
    const frames: number = Math.round(phases.end * 30);
    for (let k: number = 0; k <= frames; ++k) {
      const seconds: number = (k * phases.end) / frames;
      for (const distance of query(plan(seconds), seconds))
        out = Math.min(out, distance.distance);
    }
    return out;
  }
  const plain: ReadPosture = planned(arm);
  const kept: ReadPosture = planned({
    ...arm,
    keep: {
      subjects: [{ type: "performer", subject: "b" }],
      clearance: CLEARANCE,
    },
  });
  TestValidator.predicate(
    "without keep the arm passes through the partner",
    least(plain) < 0,
  );
  TestValidator.predicate(
    "with keep the arm stays the clearance out of the partner, less the admitted skin",
    least(kept) >= CLEARANCE - AutoMovieEngineFilmTolerance.SELF - PROBE,
  );
  const contact: number = phases.time("contact");
  const hand = prepareFrameRead(body, "right", "palm", "relaxed");
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const demand = body.poseResolution.prepareBones(hand.requiredBones());
  const palm = (plan: ReadPosture): IAutoMovieVector3 =>
    hand.read(demand.map(display(plan(contact)))).point;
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
