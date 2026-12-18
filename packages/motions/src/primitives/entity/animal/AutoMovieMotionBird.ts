import type {
  IAutoMovieEntity,
  IAutoMovieGaitTable,
  IAutoMovieMotionCourseFlight,
  IAutoMovieMotionFlightLegClimb,
  IAutoMovieMotionFlightLegLoop,
  IAutoMovieMotionFlightLegRoll,
  IAutoMovieMotionFlightLegTurn,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementLegged,
  IAutoMovieMotionTravelWings,
} from "@automovie/interface";

/** Bird actions on an articulated rig and an authored course. */
export namespace AutoMovieMotionBird {
  /** The two planting effectors of the walking rig. */
  export type WalkFoot = "leftFoot" | "rightFoot";

  /** An articulated bird, ground course and its species' measured walks. */
  export interface IWalk<Link extends string>
    extends Omit<
      IAutoMovieMotionLegged.IMove<"walk", WalkFoot, Link, "legs">,
      "cues" | "table" | "transition"
    > {
    /** The height at which the gait rows were measured, in metres. */
    reference: number;

    /** The species' gait data. Walking rows bear for at least half a stride. */
    gait: Omit<IAutoMovieGaitTable.IGait<WalkFoot, "legs">, "change" | "phases">;
  }

  /** The wing stroke and its binding to the bird's rig. */
  export interface IWings extends Omit<IAutoMovieMotionTravelWings, "type" | "mode"> {
    /** A vertical stroke or a held spread pose. */
    mode: "flap" | "flapBound" | "flapGlide" | "glide" | "soar";

    /** Zero travel is the spread pose, with hinge axes oriented per side. */
    shoulders: NonNullable<IAutoMovieMotionTravelWings["shoulders"]>;
  }

  /** A course with airborne manoeuvres. */
  export interface ICourse extends Omit<IAutoMovieMotionCourseFlight, "type" | "legs"> {
    /** Legs in the air, in order. */
    legs: readonly (
      | IAutoMovieMotionFlightLegClimb
      | IAutoMovieMotionFlightLegLoop
      | IAutoMovieMotionFlightLegRoll
      | IAutoMovieMotionFlightLegTurn
    )[];
  }

  /** An airborne wing motion bound to an entity. */
  export interface IBindWings<Link extends string> {
    /** The bird rig, whose origin follows the course. */
    entity: IAutoMovieEntity<Link>;

    /** Wing dimensions, stroke and rig bindings. */
    wings: IWings;
  }

  /** A bird and the flight course its body follows. */
  export interface IFlight<Link extends string> extends IBindWings<Link> {
    /** The authored start, manoeuvres and limits. */
    course: ICourse;
  }

  /**
   * Walk with alternating planted feet.
   *
   * Supply planting effectors `leftFoot` and `rightFoot` and measured gait
   * rows with at least half a stride of bearing. The right foot lands half a
   * stride after the left and the wings rest.
   *
   * @see https://doi.org/10.1111/j.1469-7998.1991.tb04794.x Gatesy and Biewener's measured avian stride and duty factors.
   */
  export function walk<Link extends string>(
    props: IWalk<Link>,
  ): IAutoMovieMotionMovementLegged {
    const { reference, gait, ...movement } = props;
    return {
      type: "legged",
      ...movement,
      table: {
        reference,
        order: ["walk"],
        limbs: [
          { effector: "leftFoot", pair: "legs", side: "left" },
          { effector: "rightFoot", pair: "legs", side: "right" },
        ],
        gaits: {
          walk: { ...gait, phases: { leftFoot: 0, rightFoot: 0.5 } },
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
  export function bindWings<Link extends string>(
    props: IBindWings<Link>,
    course: NonNullable<IAutoMovieMotionMovementEntity["course"]>,
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      entity: props.entity,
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
  export function flight<Link extends string>(
    props: IFlight<Link>,
  ): IAutoMovieMotionMovementEntity {
    return bindWings(props, { type: "flight", ...props.course });
  }
}
