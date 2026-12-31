/** How one point goes over a step. Everything that is not told as another way belongs to the one that the step solves. */
export interface ILagStretch {
  /** Radians per second at which the step brings it back. */
  readonly rate: number;

  /** Length of the step. */
  readonly seconds: number;

  /** Metres from the next point, above 0. */
  readonly wide: number;

  /** Greatest radians per second at which the line between both turns. */
  readonly turn: number;

  /** Greatest size of the pull that holds the distance, metres per second squared. */
  readonly pull: number;

  /** Greatest size of the pull that would take it along with the next point, metres per second squared. */
  readonly need: number;

  /** Greatest metres from the place where it would hang, and metres per second beside the speed of that place. */
  readonly off: number;
  readonly slip: number;

  /** Metres, and metres per second, by which the law has that place elsewhere. It has it there at both ends of a whole step. */
  readonly place: number;
  readonly speed: number;

  /** By how much the square of the rate of the law can be another one, per second squared. */
  readonly drift: number;

  /** Metres per second along the line, and metres, that the distance takes away at the begin. */
  readonly jump: number;
  readonly out: number;

  /** Metres, and metres per second, by which the computed state at the end can miss that way. */
  readonly ends: number;
  readonly leaves: number;

  /** Metres by which that of the next point can. */
  readonly nextEnds: number;
}
