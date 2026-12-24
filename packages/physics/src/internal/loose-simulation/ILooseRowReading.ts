/** What a row of a hold asks at one second. */
export interface ILooseRowReading {
  /** How the number grows with a movement of the first end against the second: three of a way and three of a turn, in world axes. */
  readonly way: readonly number[];

  /** How far the number is from where it shall be, metres or radians. */
  readonly miss: number;

  /** Change of where it shall be, for each second. */
  readonly rate: number;

  /** Whether it is held at one value, is pushed back from a bound that it has passed, or is free. */
  readonly state: "held" | "pushed" | "free";
}
