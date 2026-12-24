import type {
  IAutoMovieMotionConditionAtStop,
  IAutoMovieMotionConditionClear,
  IAutoMovieMotionConditionFacing,
  IAutoMovieMotionConditionStanding,
  IAutoMovieMotionConditionWith,
} from "@automovie/interface";

import type { AutoMovieMotionFixture } from "./AutoMovieMotionFixture";

/**
 * Conditions on the finished film, for bodies that share a fixture, a road or a
 * target. They move nothing. Declare the movements first, then state here what
 * must be true of them.
 */
export namespace AutoMovieMotionCondition {
  /**
   * Face a target throughout an interval, as a mounted archer must while
   * loosing. A broken condition names the windows in which the body does face
   * it.
   */
  export function facing(
    props: Omit<IAutoMovieMotionConditionFacing, "type">,
  ): IAutoMovieMotionConditionFacing {
    return { type: "facing", ...props };
  }

  /**
   * Keep passing bodies apart on the floor, each by its own margin. A broken
   * condition names both bodies, the interval and how close they come.
   */
  export function clear(
    props: Omit<IAutoMovieMotionConditionClear, "type">,
  ): IAutoMovieMotionConditionClear {
    return { type: "clear", ...props };
  }

  /**
   * Walk on a running escalator or moving walkway the way it runs.
   *
   * Someone who runs up a descending escalator on purpose breaks it, so leave
   * it out for them.
   *
   * @param conveyor The conveyor that {@link AutoMovieMotionFixture.conveyor}
   *   runs.
   * @param props The walker, and the instants they start and stop walking.
   */
  export function withConveyor<Link extends string>(
    conveyor: Pick<AutoMovieMotionFixture.IConveyor<Link>, "model" | "band">,
    props: Omit<IAutoMovieMotionConditionWith, "type" | "support">,
  ): IAutoMovieMotionConditionWith {
    return {
      type: "with",
      support: { type: "link", entity: conveyor.model.id, link: conveyor.band },
      ...props,
    };
  }

  /**
   * Keep an elevator at a landing with its doors open while someone steps in
   * or out.
   *
   * @param elevator The elevator that {@link AutoMovieMotionFixture.elevator}
   *   rides.
   * @param landing The landing, an index into the elevator's `stops.values`.
   * @param between The instants the step starts and ends.
   */
  export function docked(
    elevator: Pick<AutoMovieMotionFixture.IElevator, "model" | "stops">,
    landing: number,
    between: IBetween,
  ): IAutoMovieMotionConditionAtStop {
    return {
      type: "at-stop",
      subject: elevator.model.id,
      stops: elevator.stops,
      stop: landing,
      ...between,
    };
  }

  /** The instants a condition is judged between. */
  type IBetween = Pick<IAutoMovieMotionConditionStanding, "from" | "to">;
}
