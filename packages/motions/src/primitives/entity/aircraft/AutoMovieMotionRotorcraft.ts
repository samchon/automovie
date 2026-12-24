import type {
  IAutoMovieMotionCourseStates,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionTravelRate,
  IAutoMovieMotionTravelRotors,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Rotorcraft actions with articulated blades. */
export namespace AutoMovieMotionRotorcraft {
  /** A point the craft passes. */
  export interface IWaypoint {
    /** Seconds since the course starts, starting at zero and increasing. */
    time: number;

    /** The craft's reference point, world metres. */
    position: IAutoMovieVector3;

    /** Degrees about +Y from +Z toward +X. */
    heading?: number;

    /** Its velocity there, metres per second; free when absent. */
    velocity?: IAutoMovieVector3;
  }

  /** A quadrotor course with each rotor bound to its blades. */
  export interface ICourse extends Omit<
    IAutoMovieMotionTravelRotors,
    "type" | "rotors"
  > {
    /**
     * Points of one hover or flight arc.
     *
     * @minItems 2
     */
    waypoints: readonly IWaypoint[];

    /** Four matched rotors, each bound to its own continuous rig joint. */
    rotors: readonly (Omit<IAutoMovieMotionTravelRotors.IRotor, "link"> & {
      /** A distinct continuous joint with a +Y spin axis in the body frame. */
      link: string;
    })[];

    /**
     * Greatest tilt, degrees.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    tilt: number;
  }

  /** A quadrotor rig and its local course placed on the film clock. */
  export interface IFlight {
    /** The craft with +Y up and +Z forward and independent blade joints. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The film second corresponding to local second zero. */
    start: number;

    /** The waypoints, craft limits and rotor bindings. */
    course: ICourse;
  }

  /** One body and blade cue of a descent on the film clock. */
  export interface IKey {
    /** The cue's film second, after the preceding one. */
    time: number;

    /** World metres. */
    position: IAutoMovieVector3;

    /** World metres per second. */
    velocity: IAutoMovieVector3;

    /** Degrees about body +X. */
    pitch: number;

    /** Rotor speed, radians per second. */
    speed: number;
  }

  /** The entry and the flare, cushion and touchdown keys of a descent. */
  export interface IDescent extends IKey {
    /** Fixed heading, degrees about +Y from +Z toward +X. */
    heading: number;

    /** The rotor's direction viewed from body +Y. */
    spin: "clockwise" | "counterclockwise";

    /** Flare, cushion and touchdown keys in that order. */
    keys: readonly [flare: IKey, cushion: IKey, touchdown: IKey];
  }

  /** A single-rotor craft descending on the authored film clock. */
  export interface IAutorotation {
    /** The craft with +Y along its rotor shaft at rest. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The independent continuous blade link turning about body +Y. */
    rotor: string;

    /** The entry and the keys in film seconds. */
    descent: IDescent;
  }

  /**
   * Hover a quadrotor or fly it through its waypoints.
   *
   * @todo Waits for a rotor course that leans the craft to accelerate sideways
   *   and keeps the lean within `tilt`. Then every waypoint plays; today only a
   *   course straight up or down does.
   *
   * @see {@link https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/examples/quadrotor/quadrotor_plant.cc | Drake quadrotor plant}
   */
  export function flight(
    props: IFlight,
  ): IAutoMovieMotionMovementEntity {
    const { waypoints, tilt, ...craft } = props.course;
    return {
      type: "entity",
      model: props.model,
      course: {
        type: "states",
        start: props.start,
        states: waypoints,
        pull: { type: "uniform" },
        limits: { tilt },
      },
      travels: [{ type: "rotors", ...craft }],
    };
  }

  /**
   * Descend a single-rotor helicopter without power, flare it, cushion it and
   * set it down. The turning rotor spends its stored speed at the keys.
   *
   * @see {@link https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/hfh_ch11.pdf#page=4 | FAA Helicopter Flying Handbook, chapter 11}
   */
  export function autorotate(
    props: IAutorotation,
  ): IAutoMovieMotionMovementEntity {
    const { keys, spin, heading, ...entry } = props.descent;
    const cues: readonly IKey[] = [entry, ...keys];
    return {
      type: "entity",
      model: props.model,
      course: {
        type: "states",
        states: cues.map(
          (
            { time, position, velocity, pitch },
          ): IAutoMovieMotionCourseStates.IState => ({
            time,
            position,
            velocity,
            heading,
            pitch,
          }),
        ),
        pull: { type: "uniform" },
      },
      travels: [
        {
          type: "rate",
          link: props.rotor,
          axis: { x: 0, y: spin === "clockwise" ? -1 : 1, z: 0 },
          unit: "rad/s",
          keys: cues.map(
            ({ time, speed }): IAutoMovieMotionTravelRate.IKey => ({
              at: { time },
              rate: speed,
            }),
          ),
        },
      ],
    };
  }
}
