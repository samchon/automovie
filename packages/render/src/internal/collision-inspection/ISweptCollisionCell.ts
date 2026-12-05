import type { IAutoMovieSweptCapsuleCollision } from "@automovie/interface";

/*
 * The motion cells of one layer and the sinks the observer shares with them.
 */
/**
 * A source-certified motion cell between two named parts.
 */
export interface ISweptCollisionCell {
  /**
   * The two part paths.
   */
  readonly paths: readonly [string, string];
  /**
   * The Engine cell, without the depth the layer's windows decide.
   */
  readonly props: Omit<IAutoMovieSweptCapsuleCollision.IProps, "maxPenetration">;
  /**
   * Film seconds minus layer seconds.
   */
  readonly filmOffset: number;
}
