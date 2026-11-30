import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPanToss,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanDefaults } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { panToss } from "../../../../../packages/motions/src/tasks/internal/panToss";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A pan toss pushes the held pan forward, flicks its far lip up and pulls it
 * back level to catch, the pan riding the hand that holds its handle.
 *
 * On an m-average performer holding a pan in the right hand, the relaxed upper
 * arm hanging and the elbow flexed by the `carry.elbow` default so the pan is
 * ahead of the body, the pan's frame read as the hand's displayed grip frame
 * times the hold's offset:
 *
 * 1. The plan names `shake`, `push1`, `flick1`, `catch1`, `push2`, `flick2` and
 *    `catch2` in order for two tosses.
 * 2. At `flick1` the pan stands 0.15 m ahead of where it was held, within 10 mm,
 *    and level within 3 degrees.
 * 3. At `catch1` it is turned 25 degrees about the performer's left-right axis,
 *    far edge up, within 3 degrees, and stands 0.07 m ahead and 0.04 m up of
 *    where it was held, within 10 mm.
 * 4. At the end it is back where it was held, within 10 mm and 3 degrees.
 * 5. The hand keeps the pan through the action and after it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each toss's instants and the pan's pose at the push, the flick and the catch.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the displayed pan through the holding hand.
 * @evidence contracts/development/testing.md#independent-expectations The poses are the law's stated distances and angle in the performer's frame, compared on the resolved hand times the stored offset.
 */
export async function test_motions_tasks_pan_toss(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carried: IAutoMovieRigidTransform = {
    position: { x: 0.02, y: 0.03, z: 0.2 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPanToss.IParams> =
    motionActionContext(
      body,
      { prop: "pan", tosses: 2 },
      {
        posture: carrying(body),
        props: [pan()],
        holds: { right: "pan" },
        carried: { right: carried },
      },
    );
  const offset: IAutoMovieRigidTransform = AutoMovieMotionHumanCustody.held(
    context,
    { prop: "pan", seconds: 0 },
  )!.offset;
  const plan: IAutoMovieMotionHumanActionPlan = panToss.plan(context);
  const names: string[] = plan.events
    .filter((e: IAutoMovieMotionEvent): boolean =>
      [
        "shake",
        "push1",
        "flick1",
        "catch1",
        "push2",
        "flick2",
        "catch2",
      ].includes(e.name),
    )
    .sort(
      (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
        a.share - b.share,
    )
    .map((e: IAutoMovieMotionEvent): string => e.name);
  TestValidator.equals("instants in order", names, [
    "shake",
    "push1",
    "flick1",
    "catch1",
    "push2",
    "flick2",
    "catch2",
  ]);

  const rest: IAutoMovieRigidTransform = shown(body, plan, offset, 0);
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const pushed: IAutoMovieRigidTransform = shown(
    body,
    plan,
    offset,
    instant(plan, "flick1"),
  );
  TestValidator.predicate(
    "pushed ahead",
    distance(pushed.position, shift(rest.position, yaw, 0, 0.15)) < 0.01 &&
      angle(pushed.rotation, rest.rotation) < 3,
  );
  const flicked: IAutoMovieRigidTransform = shown(
    body,
    plan,
    offset,
    instant(plan, "catch1"),
  );
  TestValidator.predicate(
    "far lip up",
    angle(
      flicked.rotation,
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, -25),
        rest.rotation,
      ),
    ) < 3 &&
      distance(flicked.position, shift(rest.position, yaw, 0.04, 0.07)) < 0.01,
  );
  const back: IAutoMovieRigidTransform = shown(
    body,
    plan,
    offset,
    plan.duration,
  );
  TestValidator.predicate(
    "back level",
    distance(back.position, rest.position) < 0.01 &&
      angle(back.rotation, rest.rotation) < 3,
  );
  TestValidator.predicate(
    "keeps the pan",
    (plan.holds ?? []).some((h) => h.prop === "pan" && h.side === "right"),
  );
}

/*
 * Standing with the right arm carrying: the relaxed upper arm hanging clear of
 * the trunk, the elbow flexed by the `carry.elbow` default and the forearm
 * ahead, so the pan rides ahead of the body as a cook holds it over the hob.
 */
function carrying(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanPosture {
  const arms = stand.relaxed(body);
  const elbow = AutoMovieMotionHumanDefaults.ENTRIES["carry.elbow"].value;
  return stand.stance(body, { x: 0, y: 0, z: 0 }, 0, {
    ...arms,
    rightLowerArm: [typeof elbow === "number" ? elbow : 0, 0, 0],
  });
}

/*
 * The pan's displayed frame: the hand's grip frame on the resolved posture
 * times the stored offset.
 */
function shown(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  offset: IAutoMovieRigidTransform,
  seconds: number,
): IAutoMovieRigidTransform {
  const bones = poseBones(
    body,
    resolveHumanPosture(body, plan.posture(seconds)),
  );
  const grip: IAutoMovieVector3 = HumanHand.frame(
    body,
    bones,
    "right",
    "grip",
  ).point;
  const hand: IAutoMovieQuaternion = bones.get("rightHand")!.worldRotation;
  return {
    position: AutoMovieEngineVector3.add(
      grip,
      AutoMovieEngineQuaternion.rotateVector(hand, offset.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(hand, offset.rotation),
  };
}

/*
 * A point moved up and ahead in a heading's frame.
 */
function shift(
  point: IAutoMovieVector3,
  heading: IAutoMovieQuaternion,
  up: number,
  ahead: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    point,
    AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: up, z: ahead }),
  );
}

/*
 * The angle between two rotations, degrees.
 */
function angle(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return AutoMovieEngineQuaternion.angle(a, b);
}

/*
 * A plan event's second.
 */
function instant(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share * plan.duration;
}

/*
 * The distance between two points, metres.
 */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/*
 * A sauté pan at the origin, its +Z the far lip's direction.
 */
function pan(): IAutoMovieMotionHumanProp {
  return {
    subject: "pan",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
  };
}
