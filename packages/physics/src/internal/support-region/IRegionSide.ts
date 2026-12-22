/** A straight side of a level region: inside where `x * place.x + z * place.z <= offset`. */
export interface IRegionSide {
  /** Outward unit normal. */
  readonly x: number;
  readonly z: number;

  /** Metres from the mean of the contacts. */
  readonly offset: number;
}
