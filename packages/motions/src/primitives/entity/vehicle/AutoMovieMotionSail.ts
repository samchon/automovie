import type {
  IAutoMovieMotionCoursePlaning,
  IAutoMovieMotionCourseSail,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementSurface,
  IAutoMovieMotionWake,
} from "@automovie/interface";

/** Sailing, calm-water planing and the wake of a straight run. */
export namespace AutoMovieMotionSail {
  /** The displayed boat and the run's first and last film seconds. */
  export type IRun = Pick<IAutoMovieMotionMovementEntity, "model" | "start" | "end">;

  /** A hull and its sails in a constant true wind on one heading. */
  export interface ISail
    extends IRun, Omit<IAutoMovieMotionCourseSail, "type" | "turn"> {}

  /** A sailing hull and its tack or jibe. */
  export interface ITurn extends ISail {
    /** The heading after the turn, its start and its limits. */
    turn: IAutoMovieMotionCourseSail.ITurn;
  }

  /** A planing hull and its running condition. */
  export interface IPlane
    extends IRun, Omit<IAutoMovieMotionCoursePlaning, "type"> {}

  /** A hull's speed and the crest it raises. */
  export type IWake = Omit<IAutoMovieMotionWake, "type">;

  /** Hold one heading at the speed, leeway, heel and trim the wind gives. */
  export function steady(props: ISail): IAutoMovieMotionMovementEntity {
    const { model, start, end, ...course } = props;
    return {
      type: "entity",
      model,
      start,
      end,
      course: { type: "sail", ...course },
    };
  }

  /**
   * Tack through the wind or jibe through the downwind heading.
   *
   * The shortest turn crosses the wind at the bow or the stern.
   *
   * @see {@link https://www.sailing.org/inside-world-sailing/rules-regulations/racingrules | World Sailing Racing Rules 2025-2028, Appendix C rule 13}
   */
  export function turn(props: ITurn): IAutoMovieMotionMovementEntity {
    return steady(props);
  }

  /**
   * Run a hard-chine hull on the plane at its trim, rise and wetted length.
   *
   * @see {@link https://doi.org/10.5957/mt1.1964.1.4.71 | Savitsky (1964), Hydrodynamic Design of Planing Hulls}
   * @see {@link https://www.ittc.info/media/11780/75-02-02-01.pdf#page=6 | ITTC 7.5-02-02-01 (2021), section 3.3.3, static immersion datum}
   */
  export function plane(props: IPlane): IAutoMovieMotionMovementEntity {
    const { model, start, end, ...course } = props;
    return {
      type: "entity",
      model,
      start,
      end,
      course: { type: "planing", ...course },
    };
  }

  /** Raise a hull-relative wake behind a boat at one constant speed. */
  export function prepareWake(props: IWake): IAutoMovieMotionMovementSurface {
    return { type: "surface", displacement: { type: "wake", ...props } };
  }
}
