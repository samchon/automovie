/** One canonical prefix of a private boundary word, with a fit only at a complete word. */
export interface IRecoveryBoundaryNode<Value> {
  /** Continue along the next private identity. */
  readonly children: Map<string, IRecoveryBoundaryNode<Value>>;

  /** The value admitted for this entire prefix, if any. */
  value?: Value;
}
