import type {
  IAutoMovieEntity,
  IAutoMovieMotionGuideTrajectory,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionRowing,
  IAutoMovieVehicleHull,
} from "@automovie/interface";

import { ROWING_FIXED_SEAT } from "../../../internal/entity-movement/ROWING_FIXED_SEAT";
import { ROWING_SCULLS } from "../../../internal/entity-movement/ROWING_SCULLS";

/** A boat rowed along a trajectory by the stroke of its oars. */
export namespace AutoMovieMotionRowing {
  /** A rowed hull and the trajectory it follows. */
  export interface IRowed<Link extends string>
    extends Pick<IAutoMovieMotionGuideTrajectory, "trajectory" | "surface"> {
    /** The rig that names every link of the sheet. */
    entity: IAutoMovieEntity<Link>;

    /** The hull's sheet with its rowers. */
    vehicle: IAutoMovieVehicleHull<Link>;
  }

  /** A fixed-seat boat and what its stroke does otherwise. */
  export interface IPull<Link extends string> extends IRowed<Link> {
    /** Parts of the stroke that differ from the usual one; none when absent. */
    stroke?: Partial<Omit<IAutoMovieMotionRowing, "slide">>;
  }

  /** A sculling shell and its crew's stroke. */
  export interface IScull<Link extends string> extends IRowed<Link> {
    /**
     * The crew's stroke. The arc, the slips and the rhythm are the men's single
     * sculls' where absent.
     */
    stroke: Pick<IAutoMovieMotionRowing, "stroke" | "clearance"> &
      Required<Pick<IAutoMovieMotionRowing, "slide">> &
      Partial<IAutoMovieMotionRowing>;
  }

  /**
   * Pull a rowboat with the rower seated on a fixed thwart.
   *
   * It publishes the `stroke` cycle and `catch<k>` at each catch.
   */
  export function pull<Link extends string>(
    props: IPull<Link>,
  ): IAutoMovieMotionMovementVehicle {
    return row(props, { ...ROWING_FIXED_SEAT, ...props.stroke });
  }

  /**
   * Scull a racing shell with every rower sliding and feathering together.
   *
   * It publishes the `stroke` cycle and `catch<k>` at each catch.
   */
  export function scull<Link extends string>(
    props: IScull<Link>,
  ): IAutoMovieMotionMovementVehicle {
    return row(props, { ...ROWING_SCULLS, ...props.stroke });
  }

  function row<Link extends string>(
    { entity, vehicle, trajectory, surface }: IRowed<Link>,
    rowing: IAutoMovieMotionRowing,
  ): IAutoMovieMotionMovementVehicle {
    return {
      type: "vehicle",
      entity,
      vehicle,
      guide: {
        type: "trajectory",
        trajectory,
        ...(surface === undefined ? {} : { surface }),
        rowing,
      },
    };
  }
}
