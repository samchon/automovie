import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IContactScope } from "./IContactScope";

/** The drawn surfaces of one pair and what the pair admits. */
export interface IJudgeDrawnPairProps {
  /** The surface of the first part. Absent, the part draws none that can be read. */
  readonly first: ICollisionPartSurface | undefined;

  /** The surface of the second part. */
  readonly second: ICollisionPartSurface | undefined;

  /** Metres that the pair may always pass into each other. */
  readonly give: number;

  /** The active allowances of the pair, in its order. */
  readonly scopes: readonly IContactScope[];

  /** Pairs and tests that may still be spent. */
  readonly budget: ICollisionWitnessBudget;
}
