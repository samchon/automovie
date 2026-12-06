/**
 * The flight's heights and owner.
 */
export interface IClimbStairsPlantsFlight {
  /**
   * The flight's floor height, world metres.
   */
  floor: number;

  /**
   * One riser, metres.
   */
  riser: number;

  /**
   * 1 climbing up, -1 down.
   */
  sign: number;

  /**
   * The prop the flight belongs to; none on a fixed flight.
   */
  on?: string;
}
