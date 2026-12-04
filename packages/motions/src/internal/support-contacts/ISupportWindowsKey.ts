import { type ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";

/*
 * A support sequence's declared windows, including the frame each target
 * belongs to. The contact identity keeps separate placements and targets.
 */

/*
 * A solved instant of the support sequence.
 */
export interface ISupportWindowsKey {
  /*
   * Seconds since the sequence began.
   */
  time: number;
  /*
   * Contacts bearing at the solved instant.
   */
  contacts: readonly ISupportContactPlaced[];
}
