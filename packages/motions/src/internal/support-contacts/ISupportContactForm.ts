import type { IAutoMovieMotionHumanBodyFitTypes } from "@automovie/interface";

/*
 * A support planner's contact (`support`) as the whole-body fit takes it and as
 * the trajectory between keys pivots about it: the bone and point that bear, the
 * place held, the normal laid flat and the bones that bear on the floor.
 */

/**
 * A contact as the fit takes it: its target and the part that bears on the
 * floor.
 */
export interface ISupportContactForm {
  /**
   * The fit's target.
   */
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget;

  /**
   * The bones that bear on the floor, for a contact on it.
   */
  bearing?: RegExp;
}
