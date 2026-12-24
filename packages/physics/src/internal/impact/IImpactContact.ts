/** A touch or a bound that can only push apart, with its own part of the system. */
export interface IImpactContact {
  /** Its first row, along the normal. Two rows across it follow when `wide`. */
  readonly row: number;

  /** Whether it has rows across the normal. */
  readonly wide: boolean;

  /** Coefficient of friction. */
  readonly friction: number;

  /** Share of the closing speed, or of the push, that comes back. */
  readonly restitution: number;

  /** Whether that share is one of the speed and has to be reached. */
  readonly stated: boolean;

  /** Speed along the normal for a unit push along it. */
  readonly normal: number;

  /** Own values of the part across the normal, the greater one first. */
  readonly values: readonly [number, number];

  /** Cosine and sine of the first own direction against the second row. */
  readonly direction: readonly [number, number];

  /** Speed along the normal for a unit push along each own direction. */
  readonly coupling: readonly [number, number];
}
