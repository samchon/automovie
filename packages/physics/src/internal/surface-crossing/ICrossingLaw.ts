/** How deep two surfaces may lie in each other. */
export interface ICrossingLaw {
  /** The least depth that any place admits, metres. */
  readonly least: number;

  /** Whether every place admits that depth. */
  readonly even: boolean;

  /** The depth admitted between two labels, metres. A place without a label has `null`. */
  readonly allow: (first: number | null, second: number | null) => number;
}
