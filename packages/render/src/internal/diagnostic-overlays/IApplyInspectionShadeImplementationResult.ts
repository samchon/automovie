/** The handle of an applied inspection shade. */
export interface IApplyInspectionShadeImplementationResult {
  /** What the shade changed, as bits of `AutoMovieRenderInspectionEffect`. */
  effects: number;

  /**
   * Bring the shade to the scene as it stands now; call it after every change
   * of the scene and before drawing.
   */
  update: () => void;

  /**
   * Put the scene's own materials back and release the shade.
   */
  restore: () => void;
}
