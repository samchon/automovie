import type {
  IAutoMovieMotionGuideLeader,
  IAutoMovieMotionGuideTrajectory,
  IAutoMovieMotionImprint,
  IAutoMovieMotionMovementSurface,
  IAutoMovieMotionMovementVehicle,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";

/**
 * A car, wheelchair, bicycle, motorcycle, tracked vehicle or boat driven,
 * wheeled, ridden or rowed along a trajectory, or drawn by another entity.
 */
export namespace AutoMovieMotionVehicle {
  /** A vehicle and the trajectory it follows. */
  export interface IDrive extends Omit<
    IAutoMovieMotionGuideTrajectory,
    "type"
  > {
    /** The model supplies both the rig and the kinematic sheet. */
    model: IAutoMovieMotionMovementVehicle["model"];
    /** Independently driven joints on the guide clock, including its stops. */
    travels?: IAutoMovieMotionMovementVehicle["travels"];
  }

  /** A car and the path interval on which it slides. */
  export interface ISlide extends Omit<IDrive, "slips"> {
    /** The entry and exit stations, chassis angle, ramps and tyre data. */
    slide: Omit<IAutoMovieMotionVehicleDrive.ISlip, "handbrake">;
  }

  /** A straight skid with the chassis aligned to the course. */
  export interface ISkid extends Omit<ISlide, "slide"> {
    /** The rear axle locks between these stations. */
    slide: Omit<ISlide["slide"], "angle">;
  }

  /** A towed vehicle and the movement that draws it. */
  export interface ITow extends Omit<IAutoMovieMotionGuideLeader, "type"> {
    model: IAutoMovieMotionMovementVehicle["model"];
    /** Independently driven joints on the guide clock, including its stops. */
    travels?: IAutoMovieMotionMovementVehicle["travels"];
  }

  /** A drive and the tyre tracks it presses into its road. */
  export interface IImprint extends Omit<
    IAutoMovieMotionImprint,
    "type" | "contacts"
  > {
    /** The road car's drive. */
    source: IAutoMovieMotionMovementVehicle;

    /** Loaded wheel sections in nondecreasing start order. */
    contacts: readonly IAutoMovieMotionImprint.IWheel[];
  }

  /** Countersteer through a slide with the rear wheels rolling. */
  export function drift(
    props: ISlide,
  ): IAutoMovieMotionMovementVehicle {
    const { slide, ...ride } = props;
    return drive({ ...ride, slips: [{ ...slide, handbrake: false }] });
  }

  /** Lock the rear wheels with the chassis aligned to the course. */
  export function skid(
    props: ISkid,
  ): IAutoMovieMotionMovementVehicle {
    const { slide, ...ride } = props;
    return drive({ ...ride, slips: [{ ...slide, angle: 0, handbrake: true }] });
  }

  /** Lock the rear wheels and yaw the chassis through the authored turn. */
  export function handbrakeTurn(
    props: ISlide,
  ): IAutoMovieMotionMovementVehicle {
    const { slide, ...ride } = props;
    return drive({ ...ride, slips: [{ ...slide, handbrake: true }] });
  }

  /**
   * Drive, wheel, ride or row a vehicle along a trajectory.
   *
   * It publishes each wheel's spin, a chain drive's crank and a hull's stroke
   * as cycles, with the crank's top dead centres and the oars' catches.
   *
   * @todo Waits for the engine to lead wheels over a course whose curvature
   *   eases between its pieces. Then a car's or a chair's trajectory with a
   *   `transition` plays instead of being refused.
   */
  export function drive(
    props: IDrive,
  ): IAutoMovieMotionMovementVehicle {
    const { model, travels, ...guide } = props;
    return {
      type: "vehicle",
      model,
      guide: { type: "trajectory", ...guide },
      ...(travels === undefined ? {} : { travels }),
    };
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
  export function tow(
    props: ITow,
  ): IAutoMovieMotionMovementVehicle {
    const { model, travels, ...guide } = props;
    return {
      type: "vehicle",
      model,
      guide: { type: "leader", ...guide },
      ...(travels === undefined ? {} : { travels }),
    };
  }
}
