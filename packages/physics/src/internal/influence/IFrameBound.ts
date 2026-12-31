/** How far and how fast a frame can go over a time, each rounded up. */
export interface IFrameBound {
  /** Metres that are added up at most to place its origin, so it stays that near to where its axes are stated. */
  readonly reach: number;

  /** Greatest speed of its origin, metres per second. */
  readonly speed: number;

  /** Greatest turning speed, radians per second. Infinity where nothing bounds it. */
  readonly turning: number;

  /** Greatest rate of the speed of its origin, metres per second squared. */
  readonly acceleration: number;

  /** Greatest rate of its turning speed, radians per second squared. Infinity where nothing bounds it. */
  readonly twist: number;
}
