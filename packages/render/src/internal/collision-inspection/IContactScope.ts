/** One active allowance that names skin joints, in the order of its pair. */
export interface IContactScope {
  /** Skin joints of the pair's first part. Undefined: the whole part. */
  readonly first: readonly string[] | undefined;

  /** Skin joints of the pair's second part. Undefined: the whole part. */
  readonly second: readonly string[] | undefined;

  /** Allowed depth in metres. */
  readonly maxPenetration: number;
}
