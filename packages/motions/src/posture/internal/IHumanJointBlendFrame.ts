import type {
  AutoMovieEngineSwingTwistRange,
} from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationDomain,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/*
 * One ball joint's conversion basis, clinical chart and optional range.
 */
export interface IHumanJointBlendFrame {
  /*
   * The normalized basis the conversions read.
   */
  readonly basis: IAutoMovieJointAxes;

  /*
   * The clinical rest mapping used in both directions.
   */
  readonly rest: IAutoMovieRestFrame | undefined;

  /*
   * The preferred chart's domain for rotation readback.
   */
  readonly domain: IAutoMovieJointRotationDomain;

  /*
   * The constraint whose swing-twist range bounds the blend.
   */
  readonly constraint: IAutoMovieJointConstraint | null;

  /*
   * That range's prepared swing region; absent, the blend is unbounded.
   */
  readonly range: AutoMovieEngineSwingTwistRange.IPrepared | undefined;
}
