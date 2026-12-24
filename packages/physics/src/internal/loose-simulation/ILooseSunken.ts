/** A place at which one solid lies in another. */
export interface ILooseSunken {
  /** In the middle between both surfaces, metres in the world. */
  readonly place: readonly [number, number, number];

  /** Unit direction from the first solid to the second. */
  readonly normal: readonly [number, number, number];

  /** Metres by which both overlap there, negative for a gap. */
  readonly depth: number;
}
