import { HUMAN_SCHEDULE_CUT_TOLERANCE } from "../HUMAN_SCHEDULE_CUT_TOLERANCE";

/**
 * A moving partner changes approach time. A projected fixed point can seed
 * the measured search only when a full trial reports that exact lead on
 * the same placement prefix. The caller still owns the trial's verdict.
 */
export function predictContactStart(
  target: number,
  floor: number,
  rounds: number,
  project: (start: number) => number | undefined,
  measure: (start: number) => number | null,
  prefix: () => number,
): number {
  const before: number = prefix();
  let candidate: number = target;
  for (let round: number = 0; round < rounds; ++round) {
    const trial: number = Math.max(floor, candidate);
    const hint: number | undefined = project(trial);
    if (
      hint === undefined ||
      !Number.isFinite(hint) ||
      hint <= 0 ||
      prefix() !== before
    )
      break;
    candidate = target - hint;
    if (candidate < floor) break;
    if (Math.abs(trial - candidate) > HUMAN_SCHEDULE_CUT_TOLERANCE) continue;
    if (measure(trial) === hint && prefix() === before) return trial;
    break;
  }
  return target;
}
