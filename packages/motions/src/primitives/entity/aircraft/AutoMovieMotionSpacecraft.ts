import type {
  IAutoMovieMotionBodyState,
  IAutoMovieMotionCourseAscent,
  IAutoMovieMotionCourseOrbit,
  IAutoMovieMotionMovementEntity,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Spacecraft launches, orbital coasts, landings, turns and docking. */
export namespace AutoMovieMotionSpacecraft {
  /** A spacecraft model and its scene's central-body orbit. */
  export interface IOrbit {
    /** The model with its rig origin at the position described by the orbit. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** Elements about the world origin at the authored film second. */
    course: Pick<IAutoMovieMotionCourseOrbit, "epoch" | "mu"> & {
      /** Classical orbital elements. */
      elements: IAutoMovieMotionCourseOrbit.IElements;
    };
  }

  /** An orbital coast described by the craft's state at entry. */
  export interface IStateOrbit extends Pick<
    IAutoMovieMotionCourseOrbit,
    "epoch" | "mu"
  > {
    /** The model with its rig origin at the position described by the orbit. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** World position from the central body and velocity at `epoch`. */
    state: IAutoMovieMotionBodyState;
  }

  /** A spacecraft model and its staged ascent from a world pad. */
  export interface ILaunch {
    /** The craft whose root follows the ascent, with local +Y along thrust. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The launch pad, film clock, stages and pitch-over. */
    course: Omit<IAutoMovieMotionCourseAscent, "type">;
  }

  /** A powered descent that reaches its pad at an authored touchdown. */
  export interface IDescent {
    /** The craft at the burn's start, in world coordinates. */
    from: IAutoMovieMotionBodyState;

    /** The burn's film second. */
    start: number;

    /**
     * The touchdown point, world metres.
     *
     * @todo Waits for a course whose states name a frame. Then the craft lands on a
     *   pad that moves, such as a ship's deck, and the pad is named, not copied.
     */
    pad: IAutoMovieVector3;

    /** The touchdown's film second, after `start`. */
    touchdown: number;

    /**
     * The descent speed at touchdown, metres per second.
     *
     * @minimum 0
     */
    sink: number;

    /** Least thrust acceleration, metres per second squared. */
    minimum: number;

    /** Greatest thrust acceleration, metres per second squared. */
    maximum: number;

    /** Greatest tilt from vertical, degrees. */
    tilt: number;

    /** Gravity, metres per second squared. */
    gravity: number;
  }

  /** A spacecraft model and its powered landing onto a world pad. */
  export interface ILanding {
    /** The craft whose root follows the landing, with local +Y along thrust. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The entry state, burn limits and authored touchdown. */
    course: IDescent;
  }

  /** The endpoint attitudes and angular drive limits of a turn in place. */
  export interface ITurn {
    /** The attitude turned from. */
    from: IAutoMovieQuaternion;

    /** The attitude turned to, the shorter way round. */
    to: IAutoMovieQuaternion;

    /** The film second the turn begins. */
    start: number;

    /** Greatest turning speed, degrees per second. */
    rate: number;

    /** Greatest change of turning speed, degrees per second squared. */
    acceleration: number;

    /** Greatest jerk, degrees per second cubed. */
    jerk: number;
  }

  /** A spacecraft turning in place between two authored attitudes. */
  export interface ISlew {
    /** The craft with its rig origin at the centre of the turn. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The fixed world position of the rig origin, in metres. */
    position: IAutoMovieVector3;

    /** The film start, endpoint orientations and angular drive limits. */
    turn: ITurn;
  }

  /** An approach to a port in the target's frame, +Y radial and +Z prograde. */
  export interface IApproach {
    /** The circular target orbit's angular rate, radians per second. */
    rate: number;

    /** The chaser before departure, in the target's frame. */
    from: IAutoMovieMotionBodyState;

    /**
     * The docking port, target-frame metres.
     *
     * @todo Waits for a course whose states name a frame. Then the port is a site of
     *   the station, and its place and its axis are read from it.
     */
    port: IAutoMovieVector3;

    /** The port's outward unit direction. */
    axis: IAutoMovieVector3;

    /** Metres from the port the straight approach begins. */
    corridor: number;

    /** The closing speed at contact, metres per second. */
    contact: number;

    /** The film second it starts. */
    start: number;

    /** The film second it reaches the corridor. */
    corridorTime: number;

    /** The film second of contact. */
    end: number;

    /** The chaser's attitude at the start; docked attitude when absent. */
    attitude?: IAutoMovieQuaternion;
  }

  /** An approaching model and the target station's local docking course. */
  export interface IDock {
    /** The approaching model, with its docking point at its rig origin. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The port and approach in the target-local orbital frame. */
    course: IApproach;
  }

  /** Coast in a central-body orbit. */
  export function orbit(
    props: IOrbit,
  ): IAutoMovieMotionMovementEntity {
    const { elements, epoch, mu } = props.course;
    return {
      type: "entity",
      model: props.model,
      course: { type: "orbit", entry: elements, epoch, mu },
    };
  }

  /** Coast in the orbit an authored position and velocity enter. */
  export function orbitFromState(
    props: IStateOrbit,
  ): IAutoMovieMotionMovementEntity {
    const { model, state, epoch, mu } = props;
    return {
      type: "entity",
      model,
      course: { type: "orbit", entry: state, epoch, mu },
    };
  }

  /** Launch from a level pad, pitch over and follow a gravity turn. */
  export function launch(
    props: ILaunch,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "ascent", ...props.course },
    };
  }

  /** Brake a powered descent onto its pad at the authored touchdown. */
  export function land(
    props: ILanding,
  ): IAutoMovieMotionMovementEntity {
    const { from, start, pad, touchdown, sink, gravity, ...limits } = props.course;
    return {
      type: "entity",
      model: props.model,
      course: {
        type: "states",
        states: [
          { time: start, ...from },
          { time: touchdown, position: pad, velocity: { x: 0, y: -sink, z: 0 } },
        ],
        pull: { type: "uniform", gravity },
        limits,
      },
    };
  }

  /** Turn in place between two attitudes, at rest at both. */
  export function slew(
    props: ISlew,
  ): IAutoMovieMotionMovementEntity {
    const { from, to, start, ...limits } = props.turn;
    return {
      type: "entity",
      model: props.model,
      course: {
        type: "states",
        start,
        states: [
          { time: 0, position: props.position, rotation: from },
          { position: props.position, rotation: to },
        ],
        limits,
      },
    };
  }

  /**
   * Bring a craft to a port's corridor and close straight along it to
   * contact, in the target's orbital frame.
   */
  export function dock(
    props: IDock,
  ): IAutoMovieMotionMovementEntity {
    const { rate, from, port, axis, corridor, contact, start, corridorTime, end, attitude } =
      props.course;
    return {
      type: "entity",
      model: props.model,
      course: {
        type: "states",
        states: [
          {
            time: start,
            ...from,
            ...(attitude === undefined ? {} : { rotation: attitude }),
          },
          {
            time: corridorTime,
            position: port,
            approach: { axis, distance: corridor, speed: contact },
          },
          {
            time: end,
            position: port,
            approach: { axis, distance: 0, speed: contact },
          },
        ],
        pull: { type: "orbital", rate },
      },
    };
  }
}
