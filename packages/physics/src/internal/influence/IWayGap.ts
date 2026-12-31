/** The way from a frame to a place over a time, in the axes of that frame, metres. */
export interface IWayGap {
  /** Its greatest length in the state that is read. */
  readonly far: number;

  /** How far it differs between both states at the same second. */
  readonly shift: number;

  /** How far that of the state that is read leaves what it is at the begin. */
  readonly slides: number;
}
