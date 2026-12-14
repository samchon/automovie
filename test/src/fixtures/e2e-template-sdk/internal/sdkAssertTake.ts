import type {
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanVerdicts,
  type AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

/**
 * Assert what every installed-SDK take must show, through the performance's
 * public reads only, and print its real-time ratio.
 *
 * - Compare each subject's pose as exact JSON in forward, reverse and shuffled
 *   order. Include the 30 Hz grid, the last pose, action boundaries and events
 *   within each played interval.
 * - The shipped verdict report (`AutoMovieMotionHumanVerdicts.read`) over the
 *   whole take at 24 Hz is clean.
 * - The console line states the preparation milliseconds, the forward pass's
 *   sampling milliseconds and their sum over the take's duration. The ratio is
 *   printed, not asserted, because wall time on a shared runner is noisy.
 *
 * @param label What the take is, for the messages.
 * @param take The placed performance.
 * @param prepared Milliseconds the performance took to construct.
 */
export function sdkAssertTake(
  label: string,
  take: AutoMovieMotionHumanPerformance,
  prepared: number,
): void {
  assert.deepEqual(take.errors, [], label);
  assert.ok(take.end > 0 && take.performers.length > 0, label);
  const times: Set<number> = new Set([take.end]);
  for (let i: number = 0; i / 30 < take.end; ++i) times.add(i / 30);
  // Schedule events retain the full plan even when a cut ends the action early.
  for (const entry of take.schedule.entries) {
    const start: number = Math.max(0, entry.start);
    const end: number = Math.min(take.end, entry.end);
    if (start > end) continue;
    times.add(start);
    times.add(end);
    for (const { time } of entry.events ?? [])
      if (start <= time && time <= end) times.add(time);
  }
  const seconds: number[] = [...times].sort(
    (a: number, b: number): number => a - b,
  );
  const subjects = take.performers.map(({ subject }) => ({
    subject,
    poseAt: take.pose(subject),
  }));
  const read = (order: readonly number[]): Map<string, string> => {
    const poses: Map<string, string> = new Map();
    for (const t of order)
      for (const { subject, poseAt } of subjects) {
        const pose: IAutoMoviePose = poseAt(t);
        poses.set(`${subject}@${t}`, JSON.stringify(pose));
      }
    return poses;
  };
  const started: number = performance.now();
  const forward: Map<string, string> = read(seconds);
  const sampled: number = performance.now() - started;
  const reverse: Map<string, string> = read([...seconds].reverse());
  // A fixed permutation: each index swaps with one a multiplicative step away.
  const shuffled: number[] = [...seconds];
  for (let i: number = shuffled.length - 1; i > 0; --i) {
    const j: number = (i * 7919) % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  const mixed: Map<string, string> = read(shuffled);
  const frames: number = seconds.length * subjects.length;
  assert.equal(forward.size, frames, label);
  for (const { subject } of subjects)
    assert.ok(
      forward.has(`${subject}@${take.end}`),
      `${label}: missing final pose for ${subject} at ${take.end} s`,
    );
  console.log(
    `${label}: prepare ${prepared.toFixed(0)} ms, ${frames} samples ${sampled.toFixed(0)} ms (${((sampled / frames) * 1000).toFixed(0)} us each), take ${take.end.toFixed(2)} s, real-time ratio ${((prepared + sampled) / 1000 / take.end).toFixed(3)}`,
  );

  const differing: string[] = [...forward]
    .filter(
      ([key, pose]: [string, string]): boolean =>
        reverse.get(key) !== pose || mixed.get(key) !== pose,
    )
    .map(([key]: [string, string]): string => key);
  TestValidator.equals(
    `${label}: reverse and shuffled reads return the forward poses`,
    differing,
    [],
  );

  const report: IAutoMovieMotionHumanVerdicts.IReport =
    AutoMovieMotionHumanVerdicts.read(take, 24, {
      start: 0,
      end: take.end,
    });
  TestValidator.predicate(
    `${label} passes the take verdicts: ${report.clean ? "clean" : AutoMovieMotionHumanVerdicts.describe(report)}`,
    report.clean,
  );
}
