import type { IInfluenceLaw } from "./IInfluenceLaw";
import type { IInfluenceOther } from "./IInfluenceOther";

/** One influence on one body of a request. */
export interface IPreparedInfluence {
  /** Place of the body in the request. */
  readonly body: number;

  /** Place of the law in the request. */
  readonly source: number;

  /** Places of the bodies whose frames it reads. */
  readonly reads: readonly number[];

  /** The other laws that shape it, such as a fluid that fills its place first or a field that pulls it. */
  readonly others: readonly IInfluenceOther[];

  /** What it does. */
  readonly law: IInfluenceLaw;
}
