import type {
  IAutoMovieMotionConditionClear,
  IAutoMovieMotionConditionFacing,
  IAutoMovieMotionConditionStanding,
  IAutoMovieMotionConditionWith,
  IAutoMovieMotionFixture,
} from "@automovie/interface";

/**
 * Conditions on the finished film, for bodies that share a fixture, a road or a
 * target. They move nothing. Declare the movements first, then state here what
 * must be true of them.
 */
export namespace AutoMovieMotionCondition {
  /** The instants a condition is judged between. */
  type IBetween = Pick<IAutoMovieMotionConditionStanding, "from" | "to">;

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
    conveyor: Pick<IAutoMovieMotionFixture.IConveyorProps<Link>, "entity" | "band">,
    props: Omit<IAutoMovieMotionConditionWith, "type" | "support">,
  ): IAutoMovieMotionConditionWith {
    return {
      type: "with",
      support: { type: "link", entity: conveyor.entity.id, link: conveyor.band },
      ...props,
    };
  }

  /**
   * Keep an elevator at a landing with its doors open while someone steps in
   * or out.
   *
   * @param elevator The elevator that {@link AutoMovieMotionFixture.elevator}
   *   rides.
   * @param landing The landing, an index into the elevator's `landings`.
   * @param between The instants the step starts and ends.
   */
  export function docked<Link extends string>(
    elevator: Pick<
      IAutoMovieMotionFixture.IElevatorProps<Link>,
      "entity" | "car" | "landings" | "doors"
    >,
    landing: number,
    between: IBetween,
  ): IAutoMovieMotionConditionStanding {
    return {
      type: "standing",
      subject: elevator.entity.id,
      links: Object.fromEntries([
        [elevator.car, elevator.landings[landing]!],
        ...(elevator.doors ?? [])
          .filter(
            (door: IAutoMovieMotionFixture.IDoor<Link>): boolean =>
              (door.landing ?? landing) === landing,
          )
          .map(
            ({ link, open }: IAutoMovieMotionFixture.IDoor<Link>): [string, number] => [link, open],
          ),
      ]),
      from: between.from,
      to: between.to,
    };
  }
}
