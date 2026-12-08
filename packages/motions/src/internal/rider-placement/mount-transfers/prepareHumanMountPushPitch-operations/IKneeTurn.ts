/**
 * One meeting of the knee's two circles (`pitch`).
 */
export interface IKneeTurn {
  /**
   * The turn that brings the knee there, radians about the hinge.
   */
  angle: number;

  /**
   * Whether the knee bends toward the pole off the moved leg.
   */
  poled: boolean;
}
