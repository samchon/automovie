/** The owned span and the last sample needed to bracket it. */
export interface IFlightWindow {
  start: number;
  end: number;
  through: number;
}
