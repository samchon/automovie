import type { IHumanTravel } from "./IHumanTravel";

/**
 * How far a closed limb's three bones can move over a span.
 */
export interface IHumanLimbTravel {
  /** The upper arm's or thigh's. */
  upper: IHumanTravel;

  /** The forearm's or shank's. */
  lower: IHumanTravel;

  /** The hand's or foot's. */
  end: IHumanTravel;
}
