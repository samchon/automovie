import type { IStrikingDefenceTiming } from "./IStrikingDefenceTiming";
import { prepareStrikingDefenceRamp } from "./prepareStrikingDefenceRamp";

/** Read the movement, hold and recovery weight on the authored clock. */
export function prepareStrikingDefenceWeight(
  timing: Pick<IStrikingDefenceTiming, "begin" | "movement" | "hold" | "recovery">,
): (t: number) => number {
  const into: (t: number) => number = prepareStrikingDefenceRamp(
    timing.begin,
    timing.movement,
  );
  const out: (t: number) => number = prepareStrikingDefenceRamp(
    timing.hold,
    timing.recovery,
  );
  return (t: number): number => into(t) - out(t);
}
