import { HumanArmConnect } from "./HumanArmConnect";

/*
 * The arms' coordinate space: OMPL's bounds of each coordinate.
 */
export interface IHumanArmSeedSpace {
  /*
   * Each coordinate's least value, the arms' coordinates concatenated.
   */
  low: number[];

  /*
   * Each coordinate's greatest value.
   */
  high: number[];

  /*
   * Each arm's shoulder chart, a disc of its radius.
   */
  discs: HumanArmConnect.IDisc[];
}
