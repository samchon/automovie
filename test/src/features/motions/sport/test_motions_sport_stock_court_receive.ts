import {
  AutoMovieEngineAir,
  AutoMovieEngineGravity,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanActions } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { stockCourtPassFixture } from "../../internal/fixtures/stockCourtPassFixture";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { syntheticHumanPlan } from "../../internal/synthetic/syntheticHumanPlan";

/**
 * The staged two-hand catch reserves its ball at the observed interception.
 *
 * Scenarios:
 *
 * 1. A prepared drag-free flight from a 1.28 m centre crosses the receiver's
 *    reachable centre, 1.33 m high and 0.72 m ahead, 0.4 s after release. Both
 *    palms reserve that same launch at interception and share its capture.
 * 2. At the previous 48 Hz sample neither hand intersects the sphere. At
 *    interception both posed hands are tangent to the material ball.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the flight, the two-hand reservation and the geometric contact it requires.
 * @evidence contracts/development/testing.md#behavioral-verification Plans one catch against a prepared ball flight and reads the two hold claims and the displayed hand colliders.
 * @evidence contracts/development/testing.md#independent-expectations The source releases at 0.4 s and arrives 0.4 s later by the gravity equation; the stock sphere's measured radius bounds each posed hand.
 */
export async function test_motions_sport_stock_court_receive(): Promise<void> {
  const {
    body,
    ball,
    catchParams,
  }: Awaited<ReturnType<typeof stockCourtPassFixture>> =
    await stockCourtPassFixture();
  const shape: IAutoMoviePhysicalShapeSphere = ball.shapes!.find(
    (
      candidate: IAutoMoviePhysicalShape,
    ): candidate is IAutoMoviePhysicalShapeSphere =>
      candidate.kind === "sphere",
  )!;
  const sphere: NonNullable<IAutoMovieMotionPropLaunch["sphere"]> = {
    centre: shape.transform.position,
    radius: shape.radius,
  };
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    { x: 0, y: 1.28, z: 0.42 },
    sphere.centre,
  );
  const release: number = 0.4;
  const intercept: number = catchParams.intercept;
  const start: number = 0.29;
  const velocity: IAutoMovieVector3 = {
    x: 0,
    y: 0.05 / intercept + (AutoMovieEngineGravity.STANDARD * intercept) / 2,
    z: 0.72 / intercept,
  };
  const launch: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    seconds: release,
    point: origin,
    velocity,
    sphere,
  };
  function frame(seconds: number): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineAir.projectileAt(
        { origin, velocity, gravity: AutoMovieEngineGravity.DOWN },
        Math.max(0, seconds - release),
      ).position,
      rotation: ball.frame.rotation,
    };
  }
  const context =
    motionActionContext<IAutoMovieMotionHumanCatchObject.IStageParams>(
      body,
      catchParams,
      {
        subject: "receiver",
        at: { x: 0, y: 0, z: 1.57 },
        yaw: 180,
        start,
        seed: "court-witness",
        props: [ball],
        actions: {
          pass: {
            subject: "passer",
            name: "ballSport",
            family: "ballSport",
            params: { kind: "chestPass" },
            start: 0,
            entryTime: 0,
            end: 1,
            plan: {
              ...syntheticHumanPlan({ duration: 1 }),
              launches: [launch],
            },
          },
        },
      },
    );
  const law: IAutoMovieMotionHumanCatchObject.IStageLaw =
    AutoMovieMotionHumanActions.stageCatch as IAutoMovieMotionHumanCatchObject.IStageLaw;
  const plan: IAutoMovieMotionHumanCatchObject.IPlan = law.plan({
    ...context,
    prop: (name: string): IAutoMovieMotionHumanPropReader => ({
      ...context.prop(name),
      frame,
      flightApproach: (
        seconds: number,
        before: number,
      ): IAutoMovieMotionHumanPropReader.IFlightApproach => ({
        launch,
        frame: frame(seconds),
        before: frame(before),
        sample: frame,
      }),
    }),
  });
  function at(name: string): number {
    return (
      plan.events.find(
        (event: IAutoMovieMotionEvent): boolean => event.name === name,
      )!.share * plan.duration
    );
  }
  const contact: number = at("contact");
  const contactAt: number = start + contact;
  TestValidator.predicate(
    "the interception and give land on the prepared flight",
    nclose(contactAt, 0.8, 1e-10) &&
      nclose(at("secured") - contact, 0.15, 1e-10),
  );
  const holds: readonly IAutoMovieMotionPropHold[] = plan.holds ?? [];
  TestValidator.equals(
    "one reservation per catching hand",
    holds.map(
      (hold: IAutoMovieMotionPropHold): AutoMovieHumanSide => hold.side,
    ),
    ["left", "right"],
  );
  TestValidator.predicate(
    "both palms take the same launch at interception",
    holds.every(
      (hold: IAutoMovieMotionPropHold): boolean =>
        hold.prop === "ball" &&
        nclose(hold.from * plan.duration, contact, 1e-10) &&
        hold.capture?.launch === launch &&
        hold.capture?.reception === "palms" &&
        hold.capture?.handContactFrom === contactAt &&
        hold.capture.matches(frame(contactAt)),
    ),
  );

  for (const seconds of [contact - 1 / 48, contact]) {
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame(start + seconds).position,
      sphere.centre,
    );
    const { bones }: ReturnType<typeof motionActionContext.display> =
      motionActionContext.display(body, plan.posture(seconds));
    for (const side of ["left", "right"] as const) {
      let distance: number = Infinity;
      for (const segment of body.colliders.segments) {
        if (!handSegment(segment, side)) continue;
        const bone: IAutoMovieResolvedBone = bones.get(
          segment.bone as IAutoMovieResolvedBone["bone"],
        )!;
        const pose: IAutoMovieRigidTransform = {
          position: AutoMovieEngineVector3.add(
            bone.worldPosition,
            AutoMovieEngineQuaternion.rotateVector(
              bone.worldRotation,
              segment.offset,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            bone.worldRotation,
            segment.rotation,
          ),
        };
        for (const collider of segment.shapes)
          distance = Math.min(
            distance,
            AutoMovieEnginePhysics.physicalShapeSegmentDistance(
              pose,
              collider,
              centre,
              centre,
            ),
          );
      }
      TestValidator.predicate(
        `${side} hand stays clear on approach and touches at interception`,
        seconds === contact
          ? nclose(distance, sphere.radius, 1e-6)
          : distance >= sphere.radius - 1e-6,
      );
    }
  }
}

function handSegment(
  segment: IAutoMovieMotionHumanColliders.ISegment,
  side: AutoMovieHumanSide,
): boolean {
  return (
    segment.bone.startsWith(side) &&
    (segment.bone === `${side}Hand` ||
      /Thumb|Index|Middle|Ring|Little/.test(segment.bone))
  );
}
