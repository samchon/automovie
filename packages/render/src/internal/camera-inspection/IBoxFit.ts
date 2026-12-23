/** Where an eye stands so that a box fits its picture. */
export interface IBoxFit {
  /** Distance from the box's centre to the eye, metres. */
  distance: number;

  /** Half the picture's height at the centre in a parallel view, metres. */
  half: number;

  /** Near clip depth, metres. */
  near: number;

  /** Far clip depth, metres. */
  far: number;
}
