import { type IHumanLanceCouchCarriageCarriage } from "./HumanLanceCouchCarriage";

/**
 * What `HumanLanceCouchPick` found: the carriage, if any, and the least miss
 * it read.
 */
export interface IHumanLanceCouchPickPick<Laid = IHumanLanceCouchCarriageCarriage> {
  /**
   * The least-turning carriage the arm's own fit holds, or undefined.
   */
  laid: Laid | undefined;

  /**
   * The least miss read over the tried carriages, metres; for a refusal.
   */
  miss: number;
}
