/** One influence as it acts on the links of one body. */
export interface IInfluenceLaw {
  /** Number of the statement. */
  readonly statement: number;

  /** First second in which it acts, and the one at which it ends. */
  readonly during: { readonly start: number; readonly end: number };

  /** The links that it can reach. */
  readonly links: readonly number[];

  /** For each of them the error of numbers that no rig stated, as a share. 0 for none. */
  readonly doubts: readonly number[];

  /** Whether its force is one constant vector at each centre of mass. */
  readonly even: boolean;

  /** Seconds at which something that it reads may change its cubic. */
  readonly seconds: readonly number[];

  /**
   * Add its force and its moment about the origin of each link, six numbers in world
   * axes for each link.
   */
  readonly act: (
    second: number,
    links: readonly Float64Array[],
    out: Float64Array,
  ) => void;

  /**
   * Values whose change of sign bends its force, such as the slack of a tie, all from one reading and
   * always as many. With an index, return only that value during refinement.
   * `null` for none.
   */
  readonly signs: ((
    second: number,
    links: readonly Float64Array[],
    sign?: number,
  ) => readonly number[]) | null;

  /**
   * Of the links whose solids bound no volume, the one within whose bounds the centre of a field is
   * deepest, and metres of that depth. Not above 0 while it is outside of all of them.
   */
  readonly inside: ((
    second: number,
    links: readonly Float64Array[],
  ) => readonly [link: number, depth: number]) | null;

  /** Height of the lowest point of the body above the surface of a fluid, or `null`. */
  readonly entry: ((second: number, links: readonly Float64Array[]) => number) | null;

  /** Its pull and the pull at which it parts, or `null`. */
  readonly parts: {
    readonly pull: (second: number, links: readonly Float64Array[]) => number;
    readonly most: number;
  } | null;
}
