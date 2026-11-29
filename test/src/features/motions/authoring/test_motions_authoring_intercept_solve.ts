import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { stand } from "../../../../../packages/motions/src/actions/internal/stand";
import { AutoMovieMotionHumanFrame } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanIntercept } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanIntercept";
import { motionHumanTiming } from "../../../../../packages/motions/src/compose/internal/motionHumanTiming";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { observeThrownValue } from "../../internal/observeThrownValue";
import { vclose } from "../../internal/vclose";

/** Standard gravity, metres per second squared. */
const G: number = 9.80665;

/** The ball's radius, metres. */
const RADIUS: number = 0.12;

/** The ball's speed toward the catcher, metres per second. */
const SPEED: number = 10;

/** Seconds from the release to the catcher's frontal plane. */
const ARRIVAL: number = 0.8;

/**
 * The intercept solve meets a ballistic ball where its path enters a hand's
 * reach in time, pins a stated second or refuses it, and reads the partner's
 * launch.
 *
 * The ball flies a closed-form parabola released at the action's start from 8 m
 * ahead, 0.25 m to one side and 1.3 m up, at 10 m/s toward the catcher, rising
 * so it is back at 1.3 m as it crosses the catcher's frontal plane.
 *
 * Scenarios:
 *
 * 1. The earliest meeting lies on the parabola at its second, its centre within
 *    the hand's full length from that shoulder (upper arm, forearm, palm offset
 *    and the radius), the second no earlier than the aimed time of the palm's
 *    travel to the ball, its velocity the parabola's derivative, its width the
 *    ball's diameter. One bracketing step earlier the ball is out of reach or
 *    too far to reach by then.
 * 2. Solving again gives the same meeting, and the mirrored throw is met by the
 *    other hand at the same second.
 * 3. A meeting pinned at that second is returned as is; one pinned at 0.1 s, with
 *    the ball still 7 m away, is refused with `reach` on `at` and the feasible
 *    seconds containing the earliest meeting.
 * 4. A catcher standing 3 m off the path is refused with `reach` on `from`.
 * 5. A partner action that publishes no launch of the ball is refused with
 *    `participant` on `partner`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the parabola, the reach and timing bounds, the pinned and refused seconds and the partner.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public intercept owner on a context whose ball reader is a closed-form flight and reads the shoulders from the frame owner.
 * @evidence contracts/development/testing.md#independent-expectations The path, its velocity and the reach bound are written from the parabola and the body's segment lengths; the timing bound from Fitts's aimed time; mirror and refusal cases from the geometry.
 */
export async function test_motions_authoring_intercept_solve(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rise: number = (G * ARRIVAL) / 2;
  function path(side: number, seconds: number): IAutoMovieVector3 {
    return {
      x: side * 0.25,
      y: 1.3 + rise * seconds - (G * seconds * seconds) / 2,
      z: 8 - SPEED * seconds,
    };
  }
  function staged(
    side: number,
    at: IAutoMovieVector3,
    actions?: Readonly<Record<string, IAutoMovieMotionHumanPlacedAction>>,
  ): IAutoMovieMotionHumanActionContext<object> {
    const launch: IAutoMovieMotionPropLaunch = {
      prop: "ball",
      seconds: 0,
      point: path(side, 0),
      velocity: { x: 0, y: rise, z: -SPEED },
      sphere: { radius: RADIUS, centre: { x: 0, y: 0, z: 0 } },
    };
    function frame(seconds: number): IAutoMovieRigidTransform {
      return {
        position: path(side, Math.max(0, seconds)),
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      };
    }
    const reader: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "ball", frame: frame(0), points: {} },
      frame,
      launchAt: (seconds: number): IAutoMovieMotionPropLaunch | undefined =>
        seconds >= 0 && seconds <= 1.5 ? launch : undefined,
      flightApproach: (
        seconds: number,
        before: number,
      ): IAutoMovieMotionHumanPropReader.IFlightApproach => ({
        launch,
        frame: frame(seconds),
        before: frame(before),
        sample: frame,
      }),
    };
    const context: IAutoMovieMotionHumanActionContext<object> =
      motionActionContext(body, {}, { at, ...(actions ? { actions } : {}) });
    return { ...context, prop: (): IAutoMovieMotionHumanPropReader => reader };
  }
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const context: IAutoMovieMotionHumanActionContext<object> = staged(1, origin);
  const window: IAutoMovieMotionHumanIntercept.ISolve = {
    prop: "ball",
    from: 0,
    to: 1.2,
  };

  // 1. The earliest meeting against the parabola and the reach bounds.
  const met: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, window);
  const palm: number = AutoMovieEngineVector3.length(
    HumanHand.offset(body, met.side, "palm").point,
  );
  const length: number =
    body.measure.upperArm + body.measure.forearm + palm + RADIUS;
  function shoulder(
    side: AutoMovieHumanSide,
    seconds: number,
  ): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: `${side}UpperArm` },
      seconds,
    }).position;
  }
  function entryPalm(side: AutoMovieHumanSide): IAutoMovieVector3 {
    const wrist: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: { type: "link", link: `${side}Hand` }, seconds: 0 },
    );
    return AutoMovieEngineVector3.add(
      wrist.position,
      AutoMovieEngineQuaternion.rotateVector(
        wrist.rotation,
        HumanHand.offset(body, side, "palm").point,
      ),
    );
  }
  function meetable(side: AutoMovieHumanSide, seconds: number): boolean {
    const centre: IAutoMovieVector3 = path(1, seconds);
    const travel: number = Math.max(
      0,
      AutoMovieEngineVector3.distance(centre, entryPalm(side)) - RADIUS,
    );
    return (
      AutoMovieEngineVector3.distance(centre, shoulder(side, seconds)) <=
        length && seconds >= motionHumanTiming.aimed(travel, 2 * RADIUS)
    );
  }
  TestValidator.predicate(
    "the earliest meeting is on the path, within reach and in time",
    vclose(met.point, path(1, met.seconds), 1e-9) &&
      AutoMovieEngineVector3.distance(
        met.point,
        shoulder(met.side, met.seconds),
      ) <=
        length + 1e-9 &&
      met.seconds + 1e-9 >= motionHumanTiming.aimed(met.reach, 2 * RADIUS) &&
      vclose(
        met.velocity,
        { x: 0, y: rise - G * met.seconds, z: -SPEED },
        1e-6,
      ) &&
      nclose(met.width, 2 * RADIUS, 1e-12) &&
      !meetable(met.side, met.seconds - 1 / 240),
  );

  // 2. Determinism and the mirrored throw.
  const again: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, window);
  const mirrored: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(staged(-1, origin), window);
  TestValidator.predicate(
    "solving again gives the same meeting, mirrored by the other hand",
    again.seconds === met.seconds &&
      vclose(again.point, met.point, 0) &&
      mirrored.side !== met.side &&
      nclose(mirrored.seconds, met.seconds, 1e-5),
  );

  // 3. A pinned meeting, and one pinned too early.
  const pinned: IAutoMovieMotionHumanIntercept.IIntercept =
    AutoMovieMotionHumanIntercept.solve(context, {
      ...window,
      at: met.seconds,
    });
  TestValidator.predicate(
    "a reachable pinned second is kept",
    pinned.seconds === met.seconds && pinned.side === met.side,
  );
  const early: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.solve(context, { ...window, at: 0.1 }),
  ).error;
  TestValidator.predicate(
    "a pinned second with the ball far away is refused with its feasible span",
    early instanceof AutoMovieMotionHumanRefusal &&
      early.kind === "reach" &&
      early.axis === "at" &&
      early.feasible?.kind === "range" &&
      early.feasible.minimum !== null &&
      early.feasible.maximum !== null &&
      early.feasible.minimum <= met.seconds + 1 / 240 &&
      early.feasible.maximum >= met.seconds,
  );

  // 4. A catcher off the path.
  const off: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.solve(
      staged(1, { x: 3, y: 0, z: 0 }),
      window,
    ),
  ).error;
  TestValidator.predicate(
    "a catcher 3 m off the path is refused on the window",
    off instanceof AutoMovieMotionHumanRefusal &&
      off.kind === "reach" &&
      off.axis === "from",
  );

  // 5. A partner with no launch of the ball.
  const silent: IAutoMovieMotionHumanPlacedAction = {
    subject: "b",
    name: "stand",
    family: "stand",
    params: {},
    plan: stand.plan({ ...context, params: { hold: 1 } }),
    start: 0,
    entryTime: 0,
    end: 1,
  };
  const partner: unknown = observeThrownValue(() =>
    AutoMovieMotionHumanIntercept.solve(staged(1, origin, { pass: silent }), {
      ...window,
      partner: "pass",
    }),
  ).error;
  TestValidator.predicate(
    "a partner with no launch of the ball is refused",
    partner instanceof AutoMovieMotionHumanRefusal &&
      partner.kind === "participant" &&
      partner.axis === "partner",
  );
}
