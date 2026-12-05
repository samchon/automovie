import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import { type IHumanLanceCouchCarriageCarriage } from "./HumanLanceCouchCarriage";
import type { IHumanLanceCouchPickOption } from "./IHumanLanceCouchPickOption";
import type { IHumanLanceCouchPickPick } from "./IHumanLanceCouchPickPick";
import { HUMAN_LANCE_COUCH_PICK_TRIES } from "./HUMAN_LANCE_COUCH_PICK_TRIES";

/**
 * The least-turning carriage the arm's own fit holds within
 * `STRIKING_ROLL_LIMITS.MISS`, of the first `HumanLanceCouchPick.TRIES`, or undefined,
 * with the least miss read, which a refusal reports.
 */
export function HumanLanceCouchPick<Laid = IHumanLanceCouchCarriageCarriage>(
  options: readonly IHumanLanceCouchPickOption<Laid>[],
  reaches: (laid: Laid) => number,
): IHumanLanceCouchPickPick<Laid> {
  const ordered: IHumanLanceCouchPickOption<Laid>[] = [...options].sort(
    (
      a: IHumanLanceCouchPickOption<Laid>,
      b: IHumanLanceCouchPickOption<Laid>,
    ): number => a.turn - b.turn,
  );
  let miss: number = Infinity;
  for (const option of ordered.slice(0, HUMAN_LANCE_COUCH_PICK_TRIES)) {
    const read: number = reaches(option.laid);
    miss = Math.min(miss, read);
    if (read <= STRIKING_ROLL_LIMITS.MISS) return { laid: option.laid, miss };
  }
  return { laid: undefined, miss };
}

export { HUMAN_LANCE_COUCH_PICK_TRIES } from "./HUMAN_LANCE_COUCH_PICK_TRIES";

export type { IHumanLanceCouchPickOption } from "./IHumanLanceCouchPickOption";

export type { IHumanLanceCouchPickPick } from "./IHumanLanceCouchPickPick";
