import type { IEntryBound } from "./IEntryBound";
import type { IGapCase } from "./IGapCase";
import type { IInfluenceBound } from "./IInfluenceBound";
import type { IInfluenceGap } from "./IInfluenceGap";
import type { IRateTime } from "./IRateTime";
import type { IWrenchRates } from "./IWrenchRates";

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

  /** Maximum lift against gravity in newtons, only for otherwise dissipative drag. */
  readonly buoyancy?: number;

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

  /** Bounds the size of its force on the whole body over a time, newtons. `null` where nothing tells one. */
  readonly force: IInfluenceBound | null;

  /**
   * Bounds how fast what it does to each of `links` can change over a time, in their order. `null` where nothing tells how fast
   * something goes that it reads.
   */
  readonly rates: ((time: IRateTime) => readonly IWrenchRates[]) | null;

  /**
   * Bounds how far what it does to the whole body differs between two states of the root at the same second, whichever second of a
   * time that is. `null` where nothing tells how far something goes that it reads. Infinity where nothing bounds it in that time.
   */
  readonly varies: ((given: IGapCase) => IInfluenceGap) | null;

  /** Bounds from the size of the load alone where its direction can change arbitrarily. */
  readonly enclosure?: {
    readonly rates: NonNullable<IInfluenceLaw["rates"]>;
    readonly varies: NonNullable<IInfluenceLaw["varies"]>;
  };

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

  /** How deep the centre of a field is within the bounds of links whose solids bound no volume, or `null`. */
  readonly inside: {
    /** The link in which it is deepest, and metres of that depth. Not above 0 while it is outside of all of them. */
    readonly read: (
      second: number,
      links: readonly Float64Array[],
    ) => readonly [link: number, depth: number];

    /** Bounds that depth over a time. `null` where nothing tells how fast the field goes. */
    readonly bound: IInfluenceBound | null;
  } | null;

  /** Where the body lies against the surface of a fluid, or `null`. */
  readonly entry: {
    /** Height of the lowest point of the body above the surface, metres. */
    readonly read: (second: number, links: readonly Float64Array[]) => number;

    /** Prepares what bounds that over a time, or gives `null` where nothing does. Asked once, before the first reading. */
    readonly bound: () => IEntryBound | null;

    /** Least and greatest possible depth of the lowest point along a known movement. */
    readonly depth?: (time: IRateTime) => readonly [number, number];
  } | null;

  /** Its pull and the pull at which it parts, or `null`. */
  readonly parts: {
    readonly pull: (second: number, links: readonly Float64Array[]) => number;
    readonly most: number;

    /** Bounds that pull over a time. `null` where nothing tells how fast its points go. */
    readonly bound: IInfluenceBound | null;

    /** Signed pull before subtracting the breaking load, including nearby states. */
    readonly range: ((given: IGapCase) => readonly [number, number]) | null;
  } | null;
}
