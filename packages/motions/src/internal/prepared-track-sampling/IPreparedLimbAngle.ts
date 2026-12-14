/** A limb angle in radians, with its fixed value when the curve proves one. */
export interface IPreparedLimbAngle {
  read: (t: number) => number;
  constant?: number;
}
