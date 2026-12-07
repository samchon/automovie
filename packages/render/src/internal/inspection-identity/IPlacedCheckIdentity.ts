/** The identity a placed-scene check keeps between observations. */
export type IPlacedCheckIdentity = {
  readonly check: string;
  readonly key: string;
  readonly required: boolean;
  readonly paths?: readonly string[];
};
