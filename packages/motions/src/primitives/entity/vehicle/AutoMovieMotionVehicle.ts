import type {
  IAutoMovieEntity,
  IAutoMovieMotionGuideLeader,
  IAutoMovieMotionGuideTrajectory,
  IAutoMovieMotionImprint,
  IAutoMovieMotionMovementSurface,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

/**
 * A car, wheelchair, bicycle, motorcycle, tracked vehicle or boat driven,
 * wheeled, ridden or rowed along a trajectory, or drawn by another entity.
 */
export namespace AutoMovieMotionVehicle {
  /** A vehicle, its sheet and the trajectory it follows. */
  export interface IDrive<Link extends string>
    extends Omit<IAutoMovieMotionGuideTrajectory, "type"> {
    /** The rig that names every link of the sheet. */
    entity: IAutoMovieEntity<Link>;

    /** The vehicle's kinematic sheet. */
    vehicle: IAutoMovieVehicle<Link>;
  }

  /** A car and the path interval on which it slides. */
  export interface ISlide<Link extends string>
    extends Omit<IDrive<Link>, "vehicle" | "slips"> {
    /** The steered car and its wheel links. */
    vehicle: IAutoMovieVehicleAckermann<Link>;

    /** The entry and exit stations, chassis angle, ramps and tyre data. */
    slide: Omit<IAutoMovieMotionVehicleDrive.ISlip, "handbrake">;
  }

  /** A straight skid with the chassis aligned to the course. */
  export interface ISkid<Link extends string> extends Omit<ISlide<Link>, "slide"> {
    /** The rear axle locks between these stations. */
    slide: Omit<ISlide<Link>["slide"], "angle">;
  }

  /** A towed vehicle, its sheet and the movement that draws it. */
  export interface ITow<Link extends string>
    extends Omit<IAutoMovieMotionGuideLeader, "type"> {
    /** The towed rig. */
    entity: IAutoMovieEntity<Link>;

    /** The towed vehicle's sheet. */
    vehicle: IAutoMovieVehicle.ITowed<Link>;
  }

  /** A drive and the tyre tracks it presses into its road. */
  export interface IImprint extends Omit<IAutoMovieMotionImprint, "type" | "contacts"> {
    /** The road car's drive. */
    source: IAutoMovieMotionMovementVehicle;

    /** Loaded wheel sections in nondecreasing start order. */
    contacts: readonly IAutoMovieMotionImprint.IWheel[];
  }

  /** Countersteer through a slide with the rear wheels rolling. */
  export function drift<Link extends string>(
    props: ISlide<Link>,
  ): IAutoMovieMotionMovementVehicle {
    const { slide, ...ride } = props;
    return drive({ ...ride, slips: [{ ...slide, handbrake: false }] });
  }

  /** Lock the rear wheels with the chassis aligned to the course. */
  export function skid<Link extends string>(
    props: ISkid<Link>,
  ): IAutoMovieMotionMovementVehicle {
    const { slide, ...ride } = props;
    return drive({ ...ride, slips: [{ ...slide, angle: 0, handbrake: true }] });
  }

  /** Lock the rear wheels and yaw the chassis through the authored turn. */
  export function handbrakeTurn<Link extends string>(
    props: ISlide<Link>,
  ): IAutoMovieMotionMovementVehicle {
    const { slide, ...ride } = props;
    return drive({ ...ride, slips: [{ ...slide, handbrake: true }] });
  }

  /**
   * Drive, wheel, ride or row a vehicle along a trajectory.
   *
   * It publishes each wheel's spin, a chain drive's crank and a hull's stroke
   * as cycles, with the crank's top dead centres and the oars' catches.
   */
  export function drive<Link extends string>(
    props: IDrive<Link>,
  ): IAutoMovieMotionMovementVehicle {
    const { entity, vehicle, ...guide } = props;
    return { type: "vehicle", entity, vehicle, guide: { type: "trajectory", ...guide } };
  }

  /**
   * Press tyre tracks into the road a car drives on.
   *
   * A section is pressed at its start and stays after its load ends.
   */
  export function imprint(props: IImprint): IAutoMovieMotionMovementSurface {
    return { type: "surface", displacement: { type: "imprint", ...props } };
  }

  /**
   * Trail a towed vehicle behind the entity that draws it: a cart behind a
   * horse, a trailer behind a car, a limber behind a gun team.
   *
   * The coupling stays on the leader's `site` and every axle rolls without
   * sideways slip. The vehicle starts straight behind the leader.
   */
  export function tow<Link extends string>(
    props: ITow<Link>,
  ): IAutoMovieMotionMovementVehicle {
    const { entity, vehicle, ...guide } = props;
    return { type: "vehicle", entity, vehicle, guide: { type: "leader", ...guide } };
  }
}
