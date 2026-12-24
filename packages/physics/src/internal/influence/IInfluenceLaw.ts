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

  /** Values whose change of sign bends its force, such as the slack of a tie. */
  readonly signs: readonly ((
    second: number,
    links: readonly Float64Array[],
  ) => number)[];

  /** The mass of a fluid that moves along, or `null`. */
  readonly carry: IInfluenceLaw.ICarry | null;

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
export namespace IInfluenceLaw {
  /**
   * Add the mass that moves along with the root and the momentum that the links give it.
   *
   * @param mass 36 numbers row by row, or `null` when they are not asked.
   * @param driven Six numbers, or `null`.
   * @param lost Force and moment by which that momentum leaves the body or turns with
   *   the stream, six numbers, or `null`.
   */
  export type ICarry = (
    second: number,
    links: readonly Float64Array[],
    root: Float64Array,
    mass: Float64Array | null,
    driven: Float64Array | null,
    lost: Float64Array | null,
  ) => void;
}
