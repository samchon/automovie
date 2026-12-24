import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import type { IPacedSwing } from "../carriage/IPacedSwing";
import type { besides } from "../gesture/besides";

/** How somebody stands while the hands keep a place: the times, the feet and the rest of the body. */
export interface IStance extends IAutoMovieMotionHumanTemplateParams {
  /**
   * Seconds of the way into the stance.
   *
   * @exclusiveMinimum 0
   */
  readonly approach: number;

  /**
   * Seconds the stance is kept.
   *
   * @exclusiveMinimum 0
   */
  readonly hold: number;

  /**
   * Seconds of the way back. The stance stays to the action's end, for a next action to go
   * on from, when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly retract?: number;

  /** What the feet and the hips do; the entered support is kept when absent, standing or seated. */
  readonly feet?: IStance.IFeet;

  /** The head, the trunk, the face and the gaze; still when absent. */
  readonly body?: besides.IBody;

  /**
   * Movements that come and go while the stance is kept, such as a sigh or a scan, by
   * number or by rate; none when absent.
   */
  readonly swings?: readonly IPacedSwing[];
}

/** The parts of an {@link IStance}. */
export namespace IStance {
  /** The feet of somebody who stands. */
  export interface IFeet {
    /** One foot set out and brought back with the hands; both stay when absent. */
    readonly step?: IStep;

    /** The hip put out over one foot; between the feet when absent. */
    readonly weight?: IWeight;
  }

  /** A foot set out to its side or ahead. */
  export interface IStep {
    /** The foot that steps. */
    readonly side: AutoMovieHumanSide;

    /** How far out to its own side, in shoulder half-widths; negative inward. */
    readonly out: number;

    /** How far ahead, in shoulder half-widths, negative back; neither when absent. */
    readonly ahead?: number;

    /**
     * Metres the foot clears the floor.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /**
     * Seconds the weight takes to the other foot before this one leaves, each way.
     *
     * @exclusiveMinimum 0
     */
    readonly load: number;
  }

  /** A hip that bears more than the other. */
  export interface IWeight {
    /** The foot it stands over. */
    readonly side: AutoMovieHumanSide;

    /**
     * How far, 0 between the feet and 1 over that foot.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly share: number;
  }
}
