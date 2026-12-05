/**
 * The solves a frame target's places on the performer's own body need,
 * solved once by the command that reads the target, in the target's own shape.
 */
export interface IHumanFrameSolves {
  /** A carry place's forearm-clearing abduction, degrees. */
  carry?: number;

  /** A behind-head place's turn round the head, radians. */
  behindHead?: number;

  /** The solves of the base target of an offset, mirror, turn or surface patch. */
  of?: IHumanFrameSolves;

  /** The solves of the two targets of an interpolation. */
  a?: IHumanFrameSolves;
  b?: IHumanFrameSolves;

  /** The solves of the origin and roll guide of an aim. */
  at?: IHumanFrameSolves;
  roll?: IHumanFrameSolves;

  /** The solves of an aim's destination or a surface patch's nearest point. */
  toward?: IHumanFrameSolves;

  /** The solves of a mirror's plane. */
  plane?: IHumanFrameSolves;

  /** The solves of a turn's line's first end. */
  from?: IHumanFrameSolves;

  /** The solves of a turn's line's second end. */
  to?: IHumanFrameSolves;
}
