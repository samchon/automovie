/** One prefix of the keys of a tuple map. */
export interface ITupleMapNode {
  /** Longer prefixes by their next part. */
  readonly children: Map<string | number | null, ITupleMapNode>;

  /** Index of the value whose key ends here. */
  index?: number;
}
