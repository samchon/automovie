import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHookSet,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCustody";
import { stand } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { hookSet } from "../../../../../packages/motions/src/tasks/internal/hookSet";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * A hook set turns the held rod about the holding elbow, its tip rising by the
 * angle in the authored time, then holds the set a beat.
 *
 * On an m-average performer holding a rod in the right hand before the hip, the
 * elbow flexed, its grip at the rod's origin, the rod's frame read as the
 * hand's displayed grip frame times the hold's offset:
 *
 * 1. Set 60 degrees over 0.5 s, the act lasts 0.8 s (the lift and the 0.3 s hold),
 *    `set` at 0.625 of it and `relax` at its end.
 * 2. At `set` the rod's +Y is turned 60 degrees from where it lay about the
 *    horizontal axis square to it, toward up, within 3 degrees; the grip has
 *    risen on its arc about the elbow, its distance from the elbow kept within
 *    10 mm.
 * 3. The hand keeps the rod after the act.
 * 4. A lift of 100 degrees refuses on `angle`; a lift of no time refuses on
 *    `duration`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the set's angle, its timing, the kept grip and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the displayed rod through the holding hand.
 * @evidence contracts/development/testing.md#independent-expectations A rod lying along +Z turned 60 degrees up about the horizontal axis square to it points along (0, sin 60, cos 60); 0.5 s plus 0.3 s is 0.8 s, and 0.5 / 0.8 is 0.625.
 */
export async function test_motions_tasks_hook_set(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHookSet> =
    contextFor(body, { rod: "rod", angle: 60, duration: 0.5, hand: "right" });
  const offset: IAutoMovieRigidTransform = AutoMovieMotionHumanCustody.held(
    context,
    { prop: "rod", seconds: 0 },
  )!.offset;
  const plan: IAutoMovieMotionHumanActionPlan = hookSet.plan(context);
  TestValidator.predicate(
    "lasts the lift and the hold",
    nclose(plan.duration, 0.8, 1e-9),
  );
  TestValidator.predicate(
    "set at 0.625",
    nclose(share(plan, "set"), 0.625, 1e-9),
  );
  TestValidator.equals("relax at the end", share(plan, "relax"), 1);

  const entered: IAutoMovieRigidTransform = shown(body, plan, offset, 0);
  const set: IAutoMovieRigidTransform = shown(body, plan, offset, 0.5);
  // The rod as it entered, turned 60 degrees about the horizontal axis square
  // to it, toward up.
  const lay: IAutoMovieVector3 = along(entered.rotation);
  const raised: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.fromAxisAngle(
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(lay, { x: 0, y: 1, z: 0 }),
      ),
      60,
    ),
    lay,
  );
  TestValidator.predicate(
    "the tip raised 60 degrees at the set",
    degrees(along(set.rotation), raised) < 3,
  );
  // The forearm turns about the elbow, so the grip keeps its distance from
  // the elbow as it rises.
  const elbow: IAutoMovieVector3 = poseBones(
    body,
    resolveHumanPosture(body, plan.posture(0)),
  ).get("rightLowerArm")!.worldPosition;
  TestValidator.predicate(
    "the grip turns about the elbow",
    Math.abs(
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(set.position, elbow),
      ) -
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(entered.position, elbow),
        ),
    ) < 0.01 && set.position.y > entered.position.y,
  );
  TestValidator.predicate("rises toward up", along(set.rotation).y > lay.y);
  TestValidator.predicate(
    "keeps the rod",
    (plan.holds ?? []).some((h) => h.prop === "rod" && h.side === "right"),
  );
  TestValidator.equals(
    "too far",
    refusal(() =>
      hookSet.plan(contextFor(body, { rod: "rod", angle: 100, duration: 0.5 })),
    ),
    "angle",
  );
  TestValidator.equals(
    "no time",
    refusal(() =>
      hookSet.plan(contextFor(body, { rod: "rod", angle: 60, duration: 0 })),
    ),
    "duration",
  );
}

/*
 * A performer holding a rod in the right hand as an angler waits for a bite:
 * the elbow flexed and the hand before the right side a little above the
 * waist, the rod's origin at the hand's grip.
 */
function contextFor(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanHookSet,
): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHookSet> {
  const standing: IAutoMovieMotionHumanPosture = stand.posture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing,
    limbs: {
      ...standing.limbs,
      rightArm: {
        point: { x: -0.2, y: 1.05, z: 0.28 },
        bend: { x: -0.3, y: 0.9, z: -0.1 },
      },
    },
  };
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture },
  );
  const wrist: IAutoMovieQuaternion = poseBones(body, entry.entry.pose).get(
    "rightHand",
  )!.worldRotation;
  return motionActionContext(body, params, {
    posture,
    props: [rod()],
    holds: { right: "rod" },
    carried: {
      right: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(wrist),
          AHEAD,
        ),
      },
    },
  });
}

/*
 * The rod's staged world turn: its +Y laid along the world +Z.
 */
const AHEAD: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
  { x: 1, y: 0, z: 0 },
  90,
);

/*
 * The rod's displayed frame: the hand's grip frame on the resolved posture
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
 * The rod's +Y, along it.
 */
function along(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
}

/*
 * The angle between two directions, degrees.
 */
function degrees(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const cos: number =
    AutoMovieEngineVector3.dot(a, b) /
    (AutoMovieEngineVector3.length(a) * AutoMovieEngineVector3.length(b));
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

/*
 * A plan event's share.
 */
function share(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  const event: IAutoMovieMotionEvent | undefined = plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === name,
  );
  if (event === undefined) throw new Error(`The plan names no ${name}`);
  return event.share;
}

/*
 * The axis a plan refuses on, or none when it plans.
 */
function refusal(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error.axis;
    throw error;
  }
  return undefined;
}

/*
 * A fishing rod, its grip at its origin, its +Y along it.
 */
function rod(): IAutoMovieMotionHumanProp {
  return {
    subject: "rod",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
  };
}
