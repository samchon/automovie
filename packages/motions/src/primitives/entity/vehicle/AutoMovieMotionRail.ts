import type {
  IAutoMovieEntity,
  IAutoMovieMotionCoursePath,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionSpacingCoupled,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Rail and cable vehicles indexed by distance along a fixed world path. */
export namespace AutoMovieMotionRail {
  /** An authored path and the leading point's trip along it. */
  export type ITrip = Pick<IAutoMovieMotionCoursePath, "path" | "run">;

  /** One rail vehicle's body and its occupied span along the track. */
  export type ICar = IAutoMovieMotionSpacingCoupled.IMember;

  /** A train's track, motion and consist ordered from head to tail. */
  export interface ITrain extends ITrip {
    /** The cars, from the lead vehicle to the last one. */
    cars: readonly ICar[];
  }

  /** A tram trip for one vehicle spanning two track reference points. */
  export interface ITram extends ITrip {
    /** The tram car. */
    car: Omit<ICar, "gap">;
  }

  /** One cable car following a guide point along its cable. */
  export interface ICableCar<Link extends string> extends ITrip {
    /** The carriage and its authored suspension rig. */
    entity: IAutoMovieEntity<Link>;

    /** The entity's root in the cable frame, with +Z along the cable. */
    mount?: IAutoMovieRigidTransform;
  }

  /**
   * Run a train along a track: a railway consist, or a roller coaster's cars
   * over its hills, banks and loops.
   *
   * The first car's leading point follows `run` and each following car keeps
   * its arc distance behind it. The trip publishes `depart` and `arrive`.
   */
  export function train(props: ITrain): IAutoMovieMotionMovementGroup {
    const { cars, ...course } = props;
    return { type: "group", spacing: { type: "coupled", course, members: cars } };
  }

  /** Run a single tram car on its two track points. */
  export function tram(props: ITram): IAutoMovieMotionMovementEntity {
    const { car, path, run } = props;
    return {
      type: "entity",
      entity: car.entity,
      course: {
        type: "path",
        path,
        run,
        span: car.length,
        ...(car.mount === undefined ? {} : { mount: car.mount }),
      },
    };
  }

  /** Drive a cable carriage along its authored cable centreline. */
  export function cableCar<Link extends string>(
    props: ICableCar<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { entity, ...course } = props;
    return { type: "entity", entity, course: { type: "path", ...course } };
  }
}
