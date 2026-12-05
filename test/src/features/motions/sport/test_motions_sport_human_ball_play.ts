import { AutoMovieEngineAir } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropHold,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { crossing } from "../../../../../packages/motions/src/internal/ball-play/human-ball-play/crossing";
import { read } from "../../../../../packages/motions/src/internal/ball-play/human-ball-play/read";
import { standingPerformanceState } from "../../internal/fixtures/standingPerformanceState";
import { stockCourtBall } from "../../internal/fixtures/stockCourtBall";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * How near the crossing's second comes to the true one, seconds: the 1/240 s
 * step halved by each of the 40 bisection rounds.
 */
const BISECTION: number = 1 / 240 / 2 ** 40;

/**
 * `HumanBallPlay.crossing` finds when a ball passes a scoring gate: a sign
 * change of its signed distance to the gate's plane on a 1/240 s grid, closed
 * by bisection, counting only where the crossing lies inside the gate (a disc
 * by its radius, a rectangle by its half sizes).
 *
 * A disc gate of 0.25 m radius stands at (0, 1, 1) facing +Z; a rectangle 0.5
 * by 0.3 m half sizes stands at the same place.
 *
 * Scenarios:
 *
 * 1. A ball on the axis crosses the disc at 0.5 s, at its centre.
 * 2. One 0.3 m aside misses the disc but passes the rectangle.
 * 3. A window that ends before the crossing sees none; an empty window is a
 *    caller's defect and throws.
 * 4. Two caught hands keep one possession across adjoining prepared grips during a
 *    stand and a shot. The next launch starts where possession ends.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines scored gate crossing by time, signed plane and finite disc or rectangle footprint.
 * @evidence contracts/development/testing.md#behavioral-verification Queries a known ball path through both gate shapes, then reads a typed sequence of one capture, adjoining grip spans and a later launch.
 * @evidence contracts/development/testing.md#independent-expectations The center path crosses at 0.5 s. Lateral 0.3 m exceeds the disc radius but lies within the rectangle. Touching intervals [1.4, 2] and [2, 3] give one two-hand possession from interception until the launch at 3.
 */
export async function test_motions_sport_human_ball_play(): Promise<void> {
  const disc: IAutoMovieMotionHumanBallPlay.IGate = {
    kind: "disc",
    centre: { x: 0, y: 1, z: 1 },
    normal: { x: 0, y: 0, z: 1 },
    radius: 0.25,
  };
  const rectangle: IAutoMovieMotionHumanBallPlay.IGate = {
    kind: "rectangle",
    centre: { x: 0, y: 1, z: 1 },
    normal: { x: 0, y: 0, z: 1 },
    up: { x: 0, y: 1, z: 0 },
    halfWidth: 0.5,
    halfHeight: 0.3,
  };
  const scored: IAutoMovieMotionHumanBallPlay.ICrossing | undefined = crossing(
    flying(0),
    "ball",
    disc,
    0,
    1,
  );
  TestValidator.predicate(
    "through the disc's centre",
    scored !== undefined &&
      nclose(scored.time, 0.5, BISECTION + 1e-12) &&
      vclose(scored.point, { x: 0, y: 1, z: 1 }, 2 * 2 * BISECTION + 1e-12),
  );
  TestValidator.predicate(
    "beside the disc, inside the rectangle",
    crossing(flying(0.3), "ball", disc, 0, 1) === undefined &&
      crossing(flying(0.3), "ball", rectangle, 0, 1) !== undefined,
  );
  TestValidator.predicate(
    "too soon, or no window",
    crossing(flying(0), "ball", disc, 0, 0.4) === undefined &&
      throwsError(() => crossing(flying(0), "ball", disc, 1, 1)),
  );

  const ball = stockCourtBall();
  const { state }: standingPerformanceState.IResult =
    await standingPerformanceState([ball]);
  const segment: IAutoMovieMotionHumanSegment = state.people[0]!.segments[0]!;
  const origin: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const projectile = { origin, velocity, gravity: { x: 0, y: 0, z: 0 } };
  const at = AutoMovieEngineAir.prepareProjectile(projectile);
  const published = { prop: ball.subject, time: 0, point: origin, velocity };
  function flight(
    subject: string,
    launch: number,
    end: number,
  ): IAutoMovieMotionHumanPropFlight.IFlight {
    return {
      prop: ball.subject,
      launch,
      end,
      source: { ...segment, subject },
      published: { ...published },
      projectile,
      at,
      frame: (time: number): IAutoMovieRigidTransform => ({
        position: at(time - launch).position,
        rotation: ball.frame.rotation,
      }),
    };
  }
  const pass: IAutoMovieMotionHumanPropFlight.IFlight = {
    ...flight("passer", 1, 1.4),
    capturedAt: 1.4,
  };
  const shot = flight("receiver", 3, 4);
  const capture: IAutoMovieMotionPropHold.ICapture = {
    launch: pass.published,
    matches: (): boolean => true,
  };
  const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] = [
    { subject: "receiver", side: "right", start: 1.4, end: 2, caught: capture },
    { subject: "receiver", side: "left", start: 1.4, end: 2, caught: capture },
    { subject: "receiver", side: "right", start: 2, end: 3 },
    { subject: "receiver", side: "left", start: 2, end: 3 },
  ];
  const { events }: IAutoMovieMotionHumanBallPlay = read(
    {
      ...state,
      props: [{ ...state.props[0]!, grips, flights: () => [pass, shot] }],
    },
    "ball",
  );
  const possession: IAutoMovieMotionHumanBallPlay.IEvent | undefined =
    events[1];
  const release: IAutoMovieMotionHumanBallPlay.IEvent | undefined = events[2];
  TestValidator.predicate(
    "one captured possession lasts through both grip spans until the shot",
    events.length === 3 &&
      events[0]?.kind === "launch" &&
      possession?.kind === "hold" &&
      possession.subject === "receiver" &&
      possession.caught &&
      possession.hands.join() === "left,right" &&
      possession.start === 1.4 &&
      possession.end === 3 &&
      release?.kind === "launch" &&
      release.subject === "receiver" &&
      release.time === 3,
  );
}

/** A ball flying along +Z at 2 m/s, 1 m up, `x` metres aside. */
function flying(
  x: number,
): Pick<IAutoMovieMotionHumanPerformance.IView, "prop"> {
  return {
    prop: () => (seconds: number): IAutoMovieRigidTransform => ({
      position: { x, y: 1, z: 2 * seconds },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    }),
  };
}
