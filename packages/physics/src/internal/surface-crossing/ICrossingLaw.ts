/** How deep two surfaces may lie in each other, and which of their places are asked. */
export interface ICrossingLaw {
  /** The least depth that any place admits, metres. */
  readonly least: number;

  /** No place admits more than this depth, metres. */
  readonly most: number;

  /** Whether every place admits that least depth. */
  readonly even: boolean;

  /** The depth admitted between two labels, metres. A place without a label has `null`. */
  readonly allow: (first: number | null, second: number | null) => number;

  /** Whether a place between two labels counts, or `null` when all do. */
  readonly counts: ((first: number | null, second: number | null) => boolean) | null;
}
