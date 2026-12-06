import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { pickUpBottle } from "../../../../tooling/test-runner/src/support/motions/pickUpBottle";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const LIFT: number = 0.1;
const RADIUS: number = 0.035;
const SEED: string = "grasp-qa-a";
const PARAMS = {
  prop: "bottle",
  handle: "handle",
  hand: "right",
  lift: LIFT,
} satisfies IAutoMovieMotionHumanPickUp.IParams;
const CLOCK_ERROR: number = 1e-9;
const LOAD_SECONDS: number = 0.15;
// McIntosh et al. (2018), Table 1, at its shortest measured amplitude.
const LIFT_SECONDS: number = -0.30607 + 0.29727 * Math.log10(170);
const RETAIN = {
  window: { start: "lifted", end: 1 },
  kind: "inertialize",
  entry: 0,
  blend: 0.3,
  keep: ["grip"],
} as const;
const CUTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: [
    {
      window: { start: 0, end: "gripClosed" },
      kind: "inertialize",
      entry: 0,
      blend: 0.3,
    },
    RETAIN,
  ],
  walk: [RETAIN],
};

/**
 * Pin the pickup plan's rigid grip, load, lift and carry on one stored body.
 *
 * Scenarios:
 *
 * 1. The right hand takes a rigid bottle at closure. Its plan declares the
 *    same grip through the load, lift and carry, with the published cut rows.
 * 2. Composing the closure offset on a sampled grip shows half the requested
 *    vertical lift halfway through lift and the full lift at its endpoint.
 * 3. Zero lift takes the grip in place. A negative lift refuses on `lift`.
 * 4. A hand steadying the other hand's prop cannot lift it independently.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the grip, clock, cuts, rigid lift and typed refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public pickup command directly with one stored body and a fixed capsule. Reads the plan, its isolated posture and the public grip frame.
 * @evidence contracts/development/testing.md#independent-expectations The published loading time is 150 ms and the 100 mm lift uses the timing law's 170 mm floor. The minimum-jerk lift reaches half height at half time, with unchanged bottle attitude. A rigid prop composes its closure offset on the later displayed grip.
 */
export async function test_motions_handling_pickup_digit_trajectory(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = readyStance(body);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const pose: IAutoMoviePose = display(standing);
  const shoulder: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const { bottle } = pickUpBottle(
    body,
    shoulder,
    RADIUS,
    PARAMS.prop,
    PARAMS.handle,
  );
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams> =
    {
      ...motionActionContext<IAutoMovieMotionHumanPickUp.IParams>(body, PARAMS, {
        pose,
        posture: standing,
        props: [bottle],
        seed: SEED,
      }),
      random: motionActionContext.random(SEED, "a", "take", 1),
      settled: true,
    };
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanHandling.pickUp(context);
  TestValidator.equals(
    "the decisive event and named instants",
    [motion.decisive, ...motion.events.map((event) => event.name)],
    ["gripClosed", "gripClosed", "grip", "liftOff", "lifted", "upright"],
  );
  const [closed, grip, loaded, lifted, upright]: readonly number[] =
    motion.events.map((event): number => event.time);
  TestValidator.predicate(
    "the grip loads and lifts on the authored clock",
    nclose(grip!, closed!, CLOCK_ERROR) &&
      nclose(loaded! - closed!, LOAD_SECONDS, CLOCK_ERROR) &&
      nclose(lifted! - loaded!, LIFT_SECONDS, CLOCK_ERROR) &&
      nclose(upright!, motion.end, CLOCK_ERROR) &&
      0 < closed! &&
      lifted! < upright!,
  );
  TestValidator.predicate(
    "the plan reports the shared load time and uses the explicit lift",
    motion.defaults.some(
      (use) =>
        use.key === "grip.load" &&
        typeof use.value === "number" &&
        nclose(use.value, LOAD_SECONDS, CLOCK_ERROR),
    ) && !motion.defaults.some((use) => use.key === "lift.height"),
  );
  const contact = motion.contacts.find(
    (window): boolean => window.kind === "grip" && window.part === "rightHand",
  );
  TestValidator.predicate(
    "rigid custody starts at closure and lasts through carry",
    motion.holds.length === 1 &&
      motion.holds[0]?.side === PARAMS.hand &&
      motion.holds[0]?.prop === PARAMS.prop &&
      nclose(motion.holds[0].start * motion.end, closed!, CLOCK_ERROR) &&
      contact?.support.kind === "prop" &&
      contact.support.subject === PARAMS.prop &&
      contact.support.followDisplayedHand === true &&
      contact.inHand === undefined &&
      nclose(contact.start * motion.end, closed!, CLOCK_ERROR) &&
      nclose(contact.end, 1, CLOCK_ERROR),
  );
  TestValidator.equals("the declared cut rows", motion.interrupts, CUTS);

  const posture: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const bones: ReturnType<typeof body.poseResolution.prepareBones> =
    body.poseResolution.prepareBones([body.surfaces.sockets.gripRight.bone]);
  const socket: ReturnType<typeof AutoMovieMotionHumanObject.prepareGrip> =
    AutoMovieMotionHumanObject.prepareGrip(body, { side: PARAMS.hand });
  function hand(t: number): IAutoMovieRigidTransform {
    return socket(bones.map(display(posture(t, [], undefined, standing))));
  }
  const local: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(hand(closed!))(bottle.frame);
  const attitudeError: number =
    1 - Math.cos((AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 360);
  for (const [t, height] of [
    [lifted!, LIFT],
    [(loaded! + lifted!) / 2, LIFT / 2],
    [loaded!, 0],
    [lifted!, LIFT],
  ] as const) {
    const shown: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(hand(t))(local);
    TestValidator.predicate(
      "the seated bottle translates vertically with fixed attitude",
      vclose(
        shown.position,
        { ...bottle.frame.position, y: bottle.frame.position.y + height },
        AutoMovieEngineFilmTolerance.SITE,
      ) && qclose(shown.rotation, bottle.frame.rotation, attitudeError),
    );
  }

  const inPlace: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanHandling.pickUp({
      ...context,
      params: { ...PARAMS, lift: 0 },
    });
  const closedInPlace = inPlace.events.find(
    (event) => event.name === "gripClosed",
  );
  const liftedInPlace = inPlace.events.find((event) => event.name === "lifted");
  TestValidator.predicate(
    "zero lift closes and keeps the grip without a lift-off",
    closedInPlace !== undefined &&
      liftedInPlace !== undefined &&
      nclose(closedInPlace.time, liftedInPlace.time, CLOCK_ERROR) &&
      !inPlace.events.some((event) => event.name === "liftOff") &&
      inPlace.holds[0]?.prop === PARAMS.prop,
  );
  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanHandling.pickUp({
        ...context,
        params: { ...PARAMS, lift: -1e-6 },
      }),
  );
  TestValidator.equals(
    "negative lift refuses on the lift parameter",
    [refused?.kind, refused?.axis, refused?.feasible],
    [
      "parameter",
      "lift",
      { kind: "range", minimum: 0, maximum: null, unit: "m" },
    ],
  );
  const steadying: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanHandling.pickUp({
        ...context,
        entry: { ...context.entry, holds: { left: PARAMS.prop } },
      }),
  );
  TestValidator.equals(
    "the steadying hand admits only zero lift",
    [steadying?.kind, steadying?.axis, steadying?.feasible],
    ["parameter", "lift", { kind: "range", minimum: 0, maximum: 0, unit: "m" }],
  );
}

/** Declare a planted quiet fixture without preparing a standing performance. */
function readyStance(
  body: IAutoMovieMotionHumanBody,
): IAutoMovieMotionHumanPosture {
  const root: IAutoMovieVector3 = { x: 0, y: -0.005, z: body.upright.lean };
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function foot(
    side: AutoMovieHumanSide,
    toesOut: number,
  ): IAutoMovieHumanLimbGoal {
    const ankle: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
    const knee: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!;
    const toes: IAutoMovieVector3 =
      body.rest[AutoMovieEngineBoneIndex[`${side}Toes`]]!;
    const rotation: IAutoMovieQuaternion = turn(toesOut);
    return {
      point: { ...ankle, y: body.measure.ankleHeight },
      bend: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(root, knee),
        AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }),
      ),
      planted: true,
      contact: AutoMovieEngineVector3.subtract(toes, ankle),
      rotation,
    };
  }
  return {
    root,
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { ...body.relaxed, ...body.upright.joints },
    limbs: { leftLeg: foot("left", 7), rightLeg: foot("right", -7) },
  };
}
