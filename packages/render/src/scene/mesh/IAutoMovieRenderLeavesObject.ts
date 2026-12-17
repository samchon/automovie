/**
 * The leaves of a shot, taught to turn in its wind.
 *
 * `AutoMovieRenderLeaves.prepare` returns it. The caller owns it until
 * `dispose`.
 */
export interface IAutoMovieRenderLeavesObject {
  /**
   * Turn every leaf for shot-local `seconds`. Only the gusts' phases are
   * uploaded; no vertex is written, and no earlier second is read.
   */
  apply(seconds: number): void;

  /**
   * Give each mesh its own materials, attributes and bounds back and release
   * what was made; idempotent.
   */
  dispose(): void;
}
