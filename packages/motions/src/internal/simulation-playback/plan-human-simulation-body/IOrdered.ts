/**
 * A segment among its profile's in code-unit order.
 */
export interface IOrdered {
  /** Its bone. */
  bone: string;

  /** The places of the segment and those above it, the root excepted. */
  chain: readonly number[];
}
