import { AutoMovieArchetypeWaterPoloBall } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { HumanPerformancePlaceProp } from "../../../../../../packages/motions/src/internal/human-performance-reading/HumanPerformancePlaceProp";
import {
  prepareHumanPerformanceBones,
} from "../../../../../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceBones";
import { prepareSelectHumanFlight } from "../../../../../../packages/motions/src/internal/prop-custody/prepareSelectHumanFlight";
import { stageCatch } from "../../../../../../packages/motions/src/internal/prop-interception/stageCatch";
import { standingPerformanceState } from "../../../support/motions/standingPerformanceState";
import { vclose } from "../../../support/numeric/vclose";
import { prepareSweep as humanPropFlightPrepareSweep } from "../../../../../../packages/motions/src/internal/human-performance-reading/human-prop-flight/prepareSweep";
import type { IHumanPerformanceState } from "../../../../../../packages/motions/src/internal/performance-state/IHumanPerformanceState";
import { indexHumanPerformanceView } from "../../../support/motions/indexHumanPerformanceView";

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
 *    the reading action declares no catch.
 * 2. The same approach read by an action that declares it takes the ball with
 *    the right hand (`IAutoMovieMotionHumanPlaying.catching`) passes the hand
 *    and lies on its free trajectory at the read, and so does its `sample` of the
 *    same flight.
 * 3. Declaring only the left hand leaves the right one an obstacle: the ball
 *    has still not passed the hand at the read.
 * 4. The hands come from the plan's law: a one-hand `stageCatch` of the ball
 *    with the right hand declares that catch from its parameters, and its
 *    reader passes the hand as in scenario 2.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the undeclared deflection, the declared free trajectory, the other hand's declaration and the law's own declaration.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a typed launch's approach against a placed standing performer through the performance's own prop reader (`HumanPerformancePlaceProp`), given each declared catch, the last from `stageCatch.catches`, and reads the ball's frame there.
 * @evidence contracts/development/testing.md#independent-expectations The aim is the performer's right hand bone and its middle knuckle's midpoint, read from the placed bones; the free trajectory is the launch's own projectile in closed form.
 */
export async function test_motions_perform_prop_flight_reserved_hands(): Promise<void> {
  const ball = AutoMovieMotionHumanObject.prop(
    "ball",
    AutoMovieArchetypeWaterPoloBall.create(
      { circumference: 0.7, mass: 0.42 },
      3,
    ),
    { at: { x: 0, y: 0.1, z: 3 }, yaw: 0 },
  );
  const { state } = await standingPerformanceState([ball]);
  const actor: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;

  // Aim inside the resting right hand, from in front of the performer.
  const bones = prepareHumanPerformanceBones(state, "actor")(LAUNCH);
  const hand: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
    bones[AutoMovieEngineBoneIndex.rightMiddleProximal]!.worldPosition,
  )(0.5);
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.add(hand, {
    x: 0,
    y: 0,
    z: RUN,
  });
  const launch: IAutoMovieMotionPropLaunch = {
    prop: "ball",
    point: origin,
    velocity: { x: 0, y: 0, z: -SPEED },
    time: LAUNCH,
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
          ? { ...segment, motion: { ...segment.motion, launches: [launch] } }
          : segment,
    ),
  };
  const ballState: IAutoMovieMotionHumanPerformanceState.IPropState = {
    ...state.props[0]!,
  };
  const self: IHumanPerformanceState = indexHumanPerformanceView({
    ...state,
    people: [actor, launcher],
    props: [ballState],
  });
  ballState.flights = humanPropFlightPrepareSweep(self, ballState);
  ballState.activeFlight = prepareSelectHumanFlight(ballState.flights());
  // The standing performer's own reader of the ball, as an action of theirs
  // that declares a catch (or none) reads it while it is planned.
  const read: number = LAUNCH + (RUN + PAST) / SPEED;
  function at(
    catching?: IAutoMovieMotionHumanPlaying.ICatching,
  ): IAutoMovieMotionHumanPropReader.IFlightApproach | undefined {
    return HumanPerformancePlaceProp(
      self,
      "actor",
      undefined,
      (_: string, otherwise: string): string => otherwise,
      catching,
    )("ball").flightApproach!(read, read - 1e-3);
  }
  function hands(
    sides: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanPlaying.ICatching {
    return { prop: "ball", hands: sides };
  }
  // A ball still short of where the hand stands has not passed it.
  function passed(
    approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined,
  ): boolean {
    return approach !== undefined && approach.frame.position.z < hand.z;
  }

  TestValidator.predicate(
    "an undeclared hand in the way deflects the ball before the read",
    at() !== undefined && !passed(at()),
  );

  // The free trajectory: the launch's own drag-free projectile in closed form.
  const gravity: IAutoMovieVector3 = ballState.flights()[0]!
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
    at(hands(["right"]));
  TestValidator.predicate(
    "the declared hand lets the ball keep its free trajectory past the hand",
    taken !== undefined &&
      vclose(taken.frame.position, free, 1e-9) &&
      vclose(taken.sample(read).position, free, 1e-9),
  );
  TestValidator.predicate(
    "declaring the other hand leaves the right one in the way",
    at(hands(["left"])) !== undefined && !passed(at(hands(["left"]))),
  );

  // The plan's own law declares the catch from its parameters.
  const declared: IAutoMovieMotionHumanPlaying.ICatching | undefined =
    stageCatch.catches?.({
      partner: "pass",
      ball: "ball",
      hands: "one",
      hand: "right",
      intercept: read - LAUNCH,
    });
  const planned: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    at(declared);
  TestValidator.predicate(
    "a one-hand stageCatch declares its hand, and its reader passes it",
    declared !== undefined &&
      declared.prop === "ball" &&
      declared.hands.length === 1 &&
      declared.hands[0] === "right" &&
      planned !== undefined &&
      vclose(planned.frame.position, free, 1e-9),
  );
}

/** The launch's film second, inside the launcher's first one-second action. */
const LAUNCH: number = 0.5;

/** The ball's speed, metres per second: fast enough to drop 1.2 mm per 0.1 m. */
const SPEED: number = 20;
/** How far before the hand the ball starts, and past it it is read, metres. */
const RUN: number = 1;

const PAST: number = 0.3;
