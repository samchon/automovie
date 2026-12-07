import { type ISupportContactPlaced } from "./ISupportContactPlaced";
import type { SupportTrajectoryWrite } from "../locomotion/SupportTrajectoryWrite";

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
