import type { INumberRates } from "./INumberRates";

/** How high a part of a solid reaches along a normal over a time, by which its share below a plane goes. */
export interface ISpanRates {
  /** Half of its height, metres. */
  readonly span: INumberRates;

  /** The greater one of its longest half side along the normal and the sum of the others. */
  readonly major: INumberRates;

  /** The other one of both. */
  readonly minor: INumberRates;

  /** By what the greater one is greater. So far from its middle the section of the part stays the same. */
  readonly border: INumberRates;
}
