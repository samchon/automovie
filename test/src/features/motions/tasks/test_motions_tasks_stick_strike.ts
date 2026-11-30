import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSideDrumStrike,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanCustody } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanCustody";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { sideDrumStrike } from "../../../../../packages/motions/src/tasks/internal/sideDrumStrike";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A side drum stroke raises the held stick's face over the head, throws it onto
 * the head at `contact1` and rebounds, the stick kept in the hand as the act's
 * tool.
 *
 * On an m-average performer holding a stick in the right hand before a fixed
 * drum, the stick's face read as the hand's displayed grip frame times the
 * hold's offset times the face's site:
 *
 * 1. The plan names `ready`, `contact1` and `recover` in that order, with
 *    `contact1` decisive.
 * 2. At `contact1` the face lies on the head within 10 mm.
 * 3. At `ready` and at `recover` the face stands above the head (its height over
 *    the head's plane more than 0.1 m) and over it (within 10 mm across the
 *    head's plane), so the stroke falls straight onto the head.
 * 4. The hand keeps the stick and the act wields it with its `face` as the tip.
 * 5. The same plan twice gives the same samples.
 * 6. An empty stick refuses on `stick`; a stick the hand does not hold refuses its
 *    held effector on `goal.effector.prop`; a drum tilted 10 degrees refuses on
 *    `drum`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the stroke's instants, where the face is at each and the stroke's refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law on a stored body and reads the displayed stick face through the holding hand.
 * @evidence contracts/development/testing.md#independent-expectations The face's place is the hand's displayed grip frame composed with the stored offset and the stick's face site, compared with the head's site frame; 10 mm is the contact tolerance of a reached goal.
 */
export async function test_motions_tasks_stick_strike(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const level: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike> =
    contextFor(body, { hand: "right", stick: "stick", drum: "drum" }, level);
  const offset: IAutoMovieRigidTransform = AutoMovieMotionHumanCustody.held(
    context,
    { prop: "stick", seconds: 0 },
  )!.offset;
  const plan: IAutoMovieMotionHumanActionPlan = sideDrumStrike.plan(context);
  const order: string[] = plan.events
    .filter((e: IAutoMovieMotionEvent): boolean =>
      ["ready", "contact1", "recover"].includes(e.name),
    )
    .sort(
      (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
        a.share - b.share,
    )
    .map((e: IAutoMovieMotionEvent): string => e.name);
  TestValidator.equals("instants in order", order, [
    "ready",
    "contact1",
    "recover",
  ]);
  TestValidator.equals("contact1 decisive", plan.contact, "contact1");

  const struck: IAutoMovieMotionEvent["name"] = "contact1";
  const onHead: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    face(body, plan, offset, instant(plan, struck)),
    HEAD,
  );
  TestValidator.predicate(
    "face on the head at contact1",
    AutoMovieEngineVector3.length(onHead) < TOLERANCE,
  );
  for (const name of ["ready", "recover"]) {
    const above: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      face(body, plan, offset, instant(plan, name)),
      HEAD,
    );
    TestValidator.predicate(
      `face raised over the head at ${name}`,
      above.y > 0.1 && Math.hypot(above.x, above.z) < TOLERANCE,
    );
  }
  TestValidator.predicate(
    "keeps the stick",
    (plan.holds ?? []).some((h) => h.prop === "stick" && h.side === "right"),
  );
  TestValidator.equals(
    "wields the stick by its face",
    plan.wields?.tip,
    "face",
  );

  const again: IAutoMovieMotionHumanActionPlan = sideDrumStrike.plan(context);
  const samples = (p: IAutoMovieMotionHumanActionPlan): string =>
    JSON.stringify(
      [0, 0.25, 0.5, 0.75, 1].map((s: number) => p.posture(s * p.duration)),
    );
  TestValidator.equals("deterministic", samples(again), samples(plan));

  TestValidator.equals(
    "empty stick refuses",
    refusal(() =>
      sideDrumStrike.plan(
        contextFor(body, { hand: "right", stick: "", drum: "drum" }, level),
      ),
    ),
    "stick",
  );
  TestValidator.equals(
    "an unheld stick refuses the held effector",
    refusal(() =>
      sideDrumStrike.plan(
        motionActionContext(body, context.params, {
          props: [stick(), drum(level)],
        }),
      ),
    ),
    "goal.effector.prop",
  );
  TestValidator.equals(
    "tilted drum refuses",
    refusal(() =>
      sideDrumStrike.plan(
        contextFor(
          body,
          { hand: "right", stick: "stick", drum: "drum" },
          AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 10),
        ),
      ),
    ),
    "drum",
  );
}

/*
 * The drum head's centre, world metres: before the right hip at snare height.
 */
const HEAD: IAutoMovieVector3 = { x: -0.15, y: 0.7, z: 0.4 };

/*
 * The contact tolerance of a reached goal, metres.
 */
const TOLERANCE: number = 0.01;

/*
 * The stick's face, metres along the stick from its grip.
 */
const LENGTH: number = 0.35;

/*
 * A performer holding the stick in the right hand before a fixed drum whose
 * head is turned by `tilt`.
 */
function contextFor(
  body: IAutoMovieMotionHumanBody,
  params: IAutoMovieMotionHumanSideDrumStrike,
  tilt: IAutoMovieQuaternion,
): IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSideDrumStrike> {
  return motionActionContext(body, params, {
    props: [stick(), drum(tilt)],
    holds: { right: "stick" },
    carried: {
      right: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  });
}

/*
 * The stick's face in the world at a second: the hand's grip frame on the
 * resolved posture, times the stored offset, times the face's site.
 */
function face(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  offset: IAutoMovieRigidTransform,
  seconds: number,
): IAutoMovieVector3 {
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
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    grip,
    AutoMovieEngineQuaternion.rotateVector(hand, offset.position),
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    hand,
    offset.rotation,
  );
  return AutoMovieEngineVector3.add(
    position,
    AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: LENGTH }),
  );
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
 * A contact of a prop at a point along its own axes.
 */
function site(
  id: string,
  kind: IAutoMovieAffordance["kind"],
  translation: IAutoMovieVector3,
): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: {
      translation,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}

/*
 * A drumstick, its grip at its origin and its face `LENGTH` along its +Z.
 */
function stick(): IAutoMovieMotionHumanProp {
  return {
    subject: "stick",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [
      site("grip", "handle", { x: 0, y: 0, z: 0 }),
      site("face", "surface", { x: 0, y: 0, z: LENGTH }),
    ],
  };
}

/*
 * A fixed side drum, its batter head at `HEAD`, turned by `tilt`.
 */
function drum(tilt: IAutoMovieQuaternion): IAutoMovieMotionHumanProp {
  return {
    subject: "drum",
    frame: { position: HEAD, rotation: tilt },
    points: {},
    shapes: [],
    fixed: true,
    affordances: [site("head", "surface", { x: 0, y: 0, z: 0 })],
  };
}
