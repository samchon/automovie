import type { SupportTrajectoryWrite } from "../locomotion/SupportTrajectoryWrite";
import { type ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * A level contact and its flat-foot writer.
 */
export interface IPlacedBearing {
  /**
   * The bearing contact.
   */
  contact: ISupportContactPlaced;

  /**
   * Its writer.
   */
  write: SupportTrajectoryWrite;
}
