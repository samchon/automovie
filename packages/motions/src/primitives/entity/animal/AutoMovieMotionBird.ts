import type {
  AutoMovieHumanSide,
  IAutoMovieGaitTable,
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionFlightLegClimb,
  IAutoMovieMotionFlightLegLoop,
  IAutoMovieMotionFlightLegRoll,
  IAutoMovieMotionFlightLegTurn,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementGait,
  IAutoMovieMotionTravelWings,
} from "@automovie/interface";

/** Bird actions on an articulated rig and an authored course. */
export namespace AutoMovieMotionBird {
  /** An articulated bird, ground course and its species' measured walks. */
  export interface IWalk
    extends Omit<
      IAutoMovieMotionMovementGait,
      "type" | "cues" | "table" | "transition"
    > {
    /** The rig's planting effector on each side, such as `leftFoot`. */
    feet: Readonly<Record<AutoMovieHumanSide, string>>;

    /**
     * Standing leg height of the walking rig, in metres.
     *
     * @todo Waits for a gait table that takes its reference from a measure of the
     *   rig. Then this number is left out.
     */
    reference: number;

    /**
     * The species' gait data. Walking rows bear for at least half a stride. The
     * phases say when each side lands: 0 and 0.5 for an even walk, other shares for
     * a lame one.
     */
    gait: Omit<IAutoMovieGaitTable.IGait<AutoMovieHumanSide, "legs">, "change">;
  }

  /** The wing stroke and its binding to the bird's rig. */
  export interface IWings extends Omit<
    IAutoMovieMotionTravelWings,
    "type" | "mode"
  > {
    /** A vertical stroke or a held spread pose. */
    mode: "flap" | "flapBound" | "flapGlide" | "glide" | "soar";

    /** Zero travel is the spread pose, with hinge axes oriented per side. */
    shoulders: NonNullable<IAutoMovieMotionTravelWings["shoulders"]>;
  }

  /** A course with airborne manoeuvres. */
  export interface ICourse extends Omit<
    IAutoMovieMotionCourseFlight,
    "type" | "legs"
  > {
    /** Legs in the air, in order. */
    legs: readonly (
      | IAutoMovieMotionFlightLegClimb
      | IAutoMovieMotionFlightLegLoop
      | IAutoMovieMotionFlightLegRoll
      | IAutoMovieMotionFlightLegTurn
    )[];
  }

  /** An airborne wing motion bound to an entity. */
  export interface IBindWings {
    /** The bird rig, whose origin follows the course. */
    model: IAutoMovieMotionMovementGait["model"];

    /** Wing dimensions, stroke and rig bindings. */
    wings: IWings;
  }

  /** A bird and the flight course its body follows. */
  export interface IFlight extends IBindWings {
    /** The authored start, manoeuvres and limits. */
    course: ICourse;
  }

  /**
   * Walk with alternating planted feet.
   *
   * Name the rig's two planting effectors and supply measured gait rows with at
   * least half a stride of bearing. The wings rest.
   *
   * @see https://doi.org/10.1111/j.1469-7998.1991.tb04794.x Gatesy and Biewener's measured avian stride and duty factors.
   */
  export function walk(
    props: IWalk,
  ): IAutoMovieMotionMovementGait {
    const { reference, feet, gait, ...movement } = props;
    return {
      type: "legged",
      ...movement,
      table: {
        reference,
        scaling: "absolute",
        order: ["walk"],
        limbs: [
          { effector: feet.left, pair: "legs", side: "left" },
          { effector: feet.right, pair: "legs", side: "right" },
        ],
        gaits: {
          walk: {
            ...gait,
            phases: {
              [feet.left]: gait.phases.left,
              [feet.right]: gait.phases.right,
            },
          },
        },
        follow: { legs: 0 },
        hysteresis: 0,
      },
    };
  }

  /**
   * Beat or spread the wings of a bird carried by any course or movement.
   *
   * Wing time starts at the movement's first second. `glide` and `soar` keep
   * the wings spread.
   */
  export function bindWings(
    props: IBindWings,
    course: NonNullable<IAutoMovieMotionMovementEntity["course"]>,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course,
      travels: [{ type: "wings", ...props.wings }],
    };
  }

  /**
   * Fly along a prescribed course.
   *
   * To soar, supply climbing or banked legs and the `soar` wing mode.
   * Include any updraft climb in the course.
   *
   * @see https://doi.org/10.1242/jeb.150.1.171 for harmonic stroke.
   * @see https://doi.org/10.1242/jeb.000273 for intermittent timing.
   */
  export function flight(
    props: IFlight,
  ): IAutoMovieMotionMovementEntity {
    return bindWings(props, { type: "flight", ...props.course });
  }
}
