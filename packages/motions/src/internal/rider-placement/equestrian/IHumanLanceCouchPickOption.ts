import { type IHumanLanceCouchCarriageCarriage } from "./HumanLanceCouchCarriage";

/**
 * A carriage found, and how far its hand turns from the one it is weighed
 * against, radians.
 */
export interface IHumanLanceCouchPickOption<Laid = IHumanLanceCouchCarriageCarriage> {
  /**
   * The carriage.
   */
  laid: Laid;

  /**
   * Its hand's turn.
   */
  turn: number;
}
