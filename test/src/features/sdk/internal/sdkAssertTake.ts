import type {
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  type AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * Assert what every installed-SDK take must show, through the performance's
 * public reads only, and print its real-time ratio.
 *
 * - Every subject's pose read at 30 fps forward equals the pose read at the
 *   same second in reverse order and in a shuffled order, compared as exact
 *   JSON: a read depends on its second alone.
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
  const seconds: number[] = [];
  for (let i: number = 0; i / 30 <= take.duration; ++i) seconds.push(i / 30);
  const subjects: string[] = take.performers.map(
    (performer: { subject: string }): string => performer.subject,
  );
  const read = (order: readonly number[]): Map<string, string> => {
    const poses: Map<string, string> = new Map();
    for (const t of order)
      for (const subject of subjects) {
        const pose: IAutoMoviePose = take.pose(subject, t);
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
  console.log(
    `${label}: prepare ${prepared.toFixed(0)} ms, ${frames} samples ${sampled.toFixed(0)} ms (${((sampled / frames) * 1000).toFixed(0)} us each), take ${take.duration.toFixed(2)} s, real-time ratio ${((prepared + sampled) / 1000 / take.duration).toFixed(3)}`,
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
      from: 0,
      to: take.duration,
    });
  TestValidator.predicate(
    `${label} passes the take verdicts: ${report.clean ? "clean" : AutoMovieMotionHumanVerdicts.describe(report)}`,
    report.clean,
  );
}
