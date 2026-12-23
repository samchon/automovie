/** A depth law as the line `offset + scale * q` of its quantity `q`. */
export interface IDepthGrey {
  /** Whether `q` is the reciprocal of the distance instead of the distance. */
  readonly inverse: boolean;

  /** Grey per metre, or per reciprocal metre. */
  readonly scale: number;

  /** Grey where the quantity is zero. */
  readonly offset: number;
}
