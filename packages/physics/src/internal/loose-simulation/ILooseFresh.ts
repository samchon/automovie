/** Parts that begin without a memory of their own. */
export interface ILooseFresh {
  /** Matter indices (`0..matters.length - 1`) that brought no memory. */
  readonly matters: ReadonlySet<number>;

  /** Rigid or jointed group indices (`0..groups.length - 1`) that brought no memory. */
  readonly groups: ReadonlySet<number>;
}
