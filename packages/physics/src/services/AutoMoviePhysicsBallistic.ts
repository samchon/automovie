import type { IAutoMovieVector3 } from "@automovie/interface";

import { ballisticLanding } from "../internal/free-flight/ballisticLanding";
import { ballisticRange } from "../internal/free-flight/ballisticRange";
import { stepBallistic } from "../internal/free-flight/stepBallistic";

/** Particle motion under constant downward acceleration, in metres and seconds. */
export namespace AutoMoviePhysicsBallistic {
  /** Earliest and latest landing seconds over a box of launch conditions. */
  export interface IRange {
    readonly min: number;
    readonly max: number;
  }

  /** Position in metres and velocity in metres per second. */
  export interface IState {
    readonly position: IAutoMovieVector3;
    readonly velocity: IAutoMovieVector3;
  }

  /**
   * Seconds to the descending floor crossing under nonnegative gravity.
   * A start below the floor gives zero. Without a crossing the time is infinite.
   */
  export function landingTime(
    y: number,
    speed: number,
    floor: number,
    gravity: number,
  ): number {
    return ballisticLanding(y, speed, floor, gravity);
  }

  /** Landing times for the least and greatest initial height and upward speed. */
  export function landingRange(
    minY: number,
    maxY: number,
    minSpeed: number,
    maxSpeed: number,
    floor: number,
    gravity: number,
  ): IRange {
    return ballisticRange(minY, maxY, minSpeed, maxSpeed, floor, gravity);
  }

  /**
   * Evaluate the flight at the supplied travel time.
   * For a stopped particle supply its time of landing and the floor it rests on.
   */
  export function step(
    initial: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
    travel: number,
    gravity: number,
    settledFloor?: number,
  ): IState {
    return stepBallistic(initial, velocity, travel, gravity, settledFloor);
  }
}
