/**
 * Flexible plate meshes of a shot, bound to turn in a declared wind field.
 *
 * `AutoMovieRenderWindBend.prepare` returns it. The caller owns it until
 * `dispose`.
 */
export interface IAutoMovieRenderWindBendObject {
  /**
   * Update gust phases for shot-local `seconds`. Only phase uniforms are
   * written; no vertex buffer is modified and no earlier second is read.
   */
  apply(seconds: number): void;

  /**
   * Restore each mesh's materials, attributes and bounds and release owned
   * resources; idempotent.
   */
  dispose(): void;
}
