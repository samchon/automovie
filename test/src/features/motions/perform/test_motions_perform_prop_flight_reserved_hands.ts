import { AutoMovieArchetypeWaterPoloBall } from "@automovie/archetypes";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanPerformancePlaceProp } from "../../../../../packages/motions/src/perform/internal/HumanPerformancePlaceProp";
import { HumanPerformanceRead } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceRead";
import { HumanPropFlight } from "../../../../../packages/motions/src/perform/internal/HumanPropFlight";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { vclose } from "../../internal/vclose";

/** The launch's film second, inside the launcher's first one-second action. */
const LAUNCH: number = 0.5;

/** The ball's speed, metres per second: fast enough to drop 1.2 mm per 0.1 m. */
const SPEED: number = 20;

/** How far before the hand the ball starts, and past it it is read, metres. */
const RUN: number = 1;
const PAST: number = 0.3;

/**
 * A catch reads the flight it is about to take with its own hands left out.
 * Regression: a staged catch over a carrier read the ball's flight against
 * the carrier's stock hand, which then deflected the pass before the
 * interception (water polo's facing receiver, dribble push).
 *
 * Scenarios:
 *
 * 1. A ball thrown straight through a standing performer's resting right hand
 *    is deflected there, read through that performer's own prop reader, when
 *    nothing is reserved.
 * 2. The same approach with the performer's right hand reserved
 *    (`flightApproach`'s `reserved`) passes the hand and lies on its free
 *    course at the read, and so does its `sample` of the same flight.
 * 3. Reserving only the left hand leaves the right one an obstacle: the ball
 *    has still not passed the hand at the read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the unreserved deflection, the reserved free course and the other hand's reservation.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a typed launch's approach against a placed standing performer through the performance's own prop reader (`HumanPerformancePlaceProp`), with and without reserved hands, and reads the ball's frame there.
 * @evidence contracts/development/testing.md#independent-expectations The aim is the performer's right hand bone and its middle knuckle's midpoint, read from the placed bones; the free course is the launch's own projectile in closed form.
 */
export async function test_motions_perform_prop_flight_reserved_hands(): Promise<void> {
  const ball = AutoMovieMotionHumanObject.prop(
    "ball",
    AutoMovieArchetypeWaterPoloBall.create({ circumference: 0.7, mass: 0.42 }, 3),
    { at: { x: 0, y: 0.1, z: 3 }, yaw: 0 },
  );
  const { state } = await standingPerformanceState([ball]);
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people.get("actor")!;

  // Aim inside the resting right hand, from in front of the performer.
  const bones = HumanPerformanceRead.bones(state, "actor", LAUNCH);
  const hand: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
    bones.get("rightHand")!.worldPosition,
    bones.get("rightMiddleProximal")!.worldPosition,
    0.5,
  );
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.add(hand, {
    x: 0,
    y: 0,
    z: RUN,
  });
  const launch: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    point: origin,
    velocity: { x: 0, y: 0, z: -SPEED },
    seconds: LAUNCH,
  };

  // A second person launches it: the launcher is no collider, so the
  // standing performer is the only body in the way.
  const launcher: IAutoMovieMotionHumanSegment.IPerson = {
    ...actor,
    performer: { ...actor.performer, subject: "launcher" },
    segments: actor.segments.map(
      (
        segment: IAutoMovieMotionHumanSegment,
        index: number,
      ): IAutoMovieMotionHumanSegment =>
        index === 0
          ? { ...segment, plan: { ...segment.plan, launches: [launch] } }
          : segment,
    ),
  };
  const self: IAutoMovieMotionHumanPerformanceState = {
    ...state,
    people: new Map([
      ["actor", actor],
      ["launcher", launcher],
    ]),
    flights: new Map(),
    flying: new Map(),
  };
  // The standing performer's own reader of the ball, as a catch of theirs
  // reads it while it is planned.
  const reader: IAutoMovieMotionHumanPropReader = HumanPerformancePlaceProp(
    self,
    "actor",
    false,
    actor,
    0,
    (_: string, otherwise: string): string => otherwise,
  )("ball");
  const read: number = LAUNCH + (RUN + PAST) / SPEED;
  function at(
    reserved?: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
    return reader.flightApproach!(read, read - 1e-3, reserved);
  }
  // A ball still short of where the hand stands has not passed it.
  function passed(
    approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined,
  ): boolean {
    return approach !== undefined && approach.frame.position.z < hand.z;
  }

  TestValidator.predicate(
    "an unreserved hand in the way deflects the ball before the read",
    at() !== undefined && !passed(at()),
  );

  // The free course: the launch's own drag-free projectile in closed form.
  const gravity: IAutoMovieVector3 = HumanPropFlight.flights(self, "ball")[0]!
    .projectile.gravity;
  const elapsed: number = read - LAUNCH;
  const free: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineVector3.scale(launch.velocity, elapsed),
    ),
    AutoMovieEngineVector3.scale(gravity, (elapsed * elapsed) / 2),
  );
  const taken: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    at(["right"]);
  TestValidator.predicate(
    "the reserved hand lets the ball keep its free course past the hand",
    taken !== undefined &&
      vclose(taken.frame.position, free, 1e-9) &&
      vclose(taken.sample(read).position, free, 1e-9),
  );
  TestValidator.predicate(
    "reserving the other hand leaves the right one in the way",
    at(["left"]) !== undefined && !passed(at(["left"])),
  );
}
