import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * Assert what every installed-SDK take must show, through the performance's
 * public reads only, and print its real-time ratio.
 *
 * - Compare each subject's pose as exact JSON in forward, reverse and shuffled
 *   order. Include every picture, the last pose, action boundaries and events
 *   within each played interval.
 * - The shipped verdict report (`compiler.motion.audit.check`) over the
 *   whole take at the same pictures is clean.
 * - The console line states the preparation milliseconds, the forward pass's
 *   sampling milliseconds and their sum over the take's duration. The ratio is
 *   printed, not asserted, because wall time on a shared runner is noisy.
 *
 * @param label What the take is, for the messages.
 * @param take The placed performance.
 * @param prepared Milliseconds the performance took to construct.
 * @param others The subjects that are no person, such as an animal, a car or a
 *   box. They have no human pose, and the audit judges no balance of theirs.
 */
export function sdkAssertTake(
  label: string,
  compiler: AutoMovieCompiler,
  take: IAutoMoviePerformanceReader,
  subjects: readonly string[],
  prepared: number,
  others: readonly string[] = [],
): void {
  assert.equal(take.interval.start, 0, label);
  assert.ok(take.interval.end > 0 && subjects.length > 0, label);
  const times: Set<number> = new Set([take.interval.end]);
  for (let i: number = 0; i / RATE < take.interval.end; ++i)
    times.add(i / RATE);
  // Schedule events retain the full plan even when a cut ends the action early.
  for (const entry of take.actions) {
    const start: number = Math.max(0, entry.interval.start);
    const end: number = Math.min(take.interval.end, entry.interval.end);
    if (start > end) continue;
    times.add(start);
    times.add(end);
    for (const { filmSecond: time } of entry.events)
      if (start <= time && time <= end) times.add(time);
  }
  const seconds: number[] = [...times].sort(
    (a: number, b: number): number => a - b,
  );
  const read = (order: readonly number[]): Map<string, string> => {
    const poses: Map<string, string> = new Map();
    for (const filmSecond of order) {
      const sample: ReturnType<typeof take.read> = take.read({ filmSecond });
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      assert.equal(sample.value.performers.length, subjects.length);
      for (const performer of sample.value.performers) {
        assert.ok(subjects.includes(performer.id));
        assert.ok(
          performer.motion || performer.clinical || others.includes(performer.id),
          performer.id,
        );
        poses.set(performer.id + "@" + filmSecond, JSON.stringify(performer));
      }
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
  for (const subject of subjects)
    assert.ok(
      forward.has(`${subject}@${take.interval.end}`),
      `${label}: missing final pose for ${subject} at ${take.interval.end} s`,
    );
  console.log(
    `${label}: prepare ${prepared.toFixed(0)} ms, ${frames} samples ${sampled.toFixed(0)} ms (${((sampled / frames) * 1000).toFixed(0)} us each), take ${take.interval.end.toFixed(2)} s, real-time ratio ${((prepared + sampled) / 1000 / take.interval.end).toFixed(3)}`,
  );

  const differing: string[] = [...forward]
    .filter(
      ([key, pose]: [string, string]): boolean =>
        reverse.get(key) !== pose || mixed.get(key) !== pose,
    )
    .map(([key]: [string, string]): string => key);
  assert.deepEqual(
    differing,
    [],
    `${label}: reverse and shuffled reads return the forward poses`,
  );

  const report: ReturnType<typeof compiler.motion.audit.check> =
    compiler.motion.audit.check(take, { numerator: RATE, denominator: 1 });
  if (!report.success) assert.fail(JSON.stringify(report.errors));
  // @todo Waits for the audit to return every condition that the declarations of a
  //   subject promise, with a verdict or the reason it was not checked. Then this
  //   asks that none is open, names no condition and needs no list of others.
  for (const subject of subjects)
    assert.ok(others.includes(subject) || report.value.some(({ condition }) =>
      condition[0] === "human-balance" && condition[1] === subject,
    ), label + " missing balance audit for " + subject);
  for (const check of report.value) {
    const verdict: IAutoMovieCompilerMotion.ICheck["verdict"] = check.verdict;
    assert.deepEqual(check.findings, [], JSON.stringify(check.condition));
    if (verdict.type !== "proof" && verdict.type !== "sampled") {
      // A dense cast can have millions of per-pair witnesses. Report a
      // representative witness of the failing kind and retain the counts.
      const witness = check.evidence.find(
        (item) => item.verdict.type === verdict.type,
      );
      assert.fail(
        JSON.stringify({
          label,
          condition: check.condition,
          interval: check.interval,
          verdict,
          samples: check.samples.length,
          evidence: check.evidence.length,
          witness,
        }),
      );
    }
  }
}

/** Pictures per second at which a take is read and judged. */
const RATE: number = 30;
