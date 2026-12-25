import type { IInfluenceLaw } from "./IInfluenceLaw";

/** One influence on one body of a request. */
export interface IPreparedInfluence {
  /** Place of the body in the request. */
  readonly body: number;

  /** Place of the law in the request. */
  readonly source: number;

  /** Places of the bodies whose frames it reads. */
  readonly reads: readonly number[];

  /** Seconds at which another one begins or ceases to take its place. */
  readonly edges: readonly number[];

  /** What it does. */
  readonly law: IInfluenceLaw;
}
