import type { ISupportLimit } from "./ISupportLimit";

/** Contacts that balance the body nowhere, as on a slope steeper than its friction. */
export interface IUnbalancedSupport {
  readonly success: false;

  /** The limit of the contacts that the force on the body breaks at every place. */
  readonly limit: ISupportLimit;

  /** Sum of the contact forces, newtons, up to which that is proven. */
  readonly load: number;
}
