import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

import { digest } from "./digest.ts";
import type { loadCast } from "./loadCast.ts";
import { measure } from "./measure.ts";
import { sampleSession } from "./sampleSession.ts";
import type { sessionRequests } from "./sessionRequests.ts";
import { sessionSeeks } from "./sessionSeeks.ts";
import type { sessionTrace } from "./sessionTrace.ts";

type Trace = ReturnType<typeof sessionTrace>;

/** Force the same report, preparation findings and one-sided plays on each history. */
export function readSession(
  source: Pick<loadCast.ISource, "compiler" | "kinematics">,
  knot: Parameters<typeof sessionSeeks>[1],
  compiler: AutoMovieCompiler,
  staging: IAutoMovieStaging,
  value: sessionRequests.Value,
  state: sessionRequests.IBatch["state"],
  trace: Trace,
  named: boolean,
  first: boolean,
) {
  let observationMs = 0;
  function observe<T>(run: () => T): T {
    const start = performance.now();
    const value = run();
    observationMs += performance.now() - start;
    return value;
  }
  const request = { staging: named ? staging.id : staging };
  const publication = named && value !== "unpublished" ? measure(() => first ? compiler.add(staging) : compiler.update(staging)) : undefined;
  if (publication) {
    observe(() => trace.record("publication", publication.value));
    assert(publication.value.success && publication.value.value);
  }
  const { value: result, timing } = measure(() => compiler.staging.motion(request));
  if (value === "unpublished") {
    assert(!result.success && result.value === null, "An unpublished staging must have no motion");
    assert(result.errors.some(error => error.kind === "reference"));
  } else if (value === "missing") assert(!result.success, "A missing end must have a finding");
  else assert(result.value, "A valid staging must give a playable result");
  const motionDigest = measure(() => result.value?.digest);
  const outputHash = observe(() => digest(result));
  const compilation = measure(() => compiler.staging.compile(request));
  const compiled = compilation.value.value;
  const reportDigest = measure(() => [compiled?.motion.digest, compiled?.report.motion]);
  observe(() => trace.record("prepared", compilation.value));
  if (value === "first" || value === "other" || value === "detached" || value === "moved") {
    const goal = compiled?.report.statements.find(one => one.statement.path.join("/") === "walk/swing3");
    const second = value === "moved" ? 1.75 : 1.7;
    assert(goal && goal.answers.length > 0, "The selected goal must be measured");
    for (const { interval } of goal.answers)
      assert.deepEqual(interval, { start: second, end: second }, "The goal must follow only its selected instant");
  }
  const stages = {
    publishMs: publication?.timing.wallMs ?? 0,
    materializeMs: motionDigest.timing.wallMs + reportDigest.timing.wallMs,
    reportMs: compilation.timing.wallMs,
    prepareMs: 0, firstReadMs: 0, furtherReadsMs: 0,
    storeMs: 0, restoreMs: 0, restoredPrepareMs: 0, restoredReadMs: 0, retainedReadMs: 0,
  };
  const findings = [...(result.success ? [] : result.errors), ...(result.warnings ?? [])];
  if (value === "missing") assert.ok(findings.length, "The failed edit must have an ordered finding");
  if (result.value === null) return { result, outputHash, timing, stages, findings, observationMs };
  assert(compiled);
  const motion = result.value;
  const { start, end } = motion.interval;
  const seeks = observe(() => sessionSeeks(motion, knot));
  const playing = source.kinematics.AutoMovieKinematicsMotionPlaying;
  const preparation = measure(() => ({
    playback: playing.prepare({ motion }),
    loads: compiler.staging.prepareLoads(request),
  }));
  const { playback, loads } = preparation.value;
  stages.prepareMs = preparation.timing.wallMs;
  observe(() => trace.record("prepared", {
    playback: { ...playback, value: playback.value !== null },
    loads: { ...loads, value: loads.value !== null },
  }));
  const read = (capture: Trace, kind: string, account?: (first: boolean, ms: number) => void) =>
    sampleSession(start, end, props => ({
      motion: playback.value.read(props), loads: loads.value?.read(props),
    }), capture, kind, seeks, account);
  const readerHash = observe(() => read(trace, "reader", (first, ms) => {
    if (first) stages.firstReadMs += ms;
    else stages.furtherReadsMs += ms;
  }));
  observationMs -= stages.firstReadMs + stages.furtherReadsMs;
  if (state === "restored") {
    const identity = "session-archive";
    const { AutoMovieCompilerMotionStoring: storing, AutoMovieCompilerMotionLoading: loading } = source.compiler;
    const store = measure(() => storing.store({ compilation: compiled, identity }));
    stages.storeMs = store.timing.wallMs;
    observe(() => trace.record("archive", store.value));
    assert(store.value.success);
    const bytes = store.value.value;
    const original = observe(() => Uint8Array.from(bytes));
    const restore = measure(() => loading.load({ bytes, identity }));
    stages.restoreMs = restore.timing.wallMs;
    observe(() => {
      assert.deepEqual(bytes, original);
      trace.record("archive", restore.value);
    });
    assert(restore.value.success);
    const recovered = restore.value.value;
    observe(() => {
      const rewrite = storing.store({ compilation: recovered, identity });
      assert(rewrite.success);
      assert.deepEqual(rewrite.value, original, "Rewriting the restored staging changed an archive byte");
    });
    const prepared = measure(() => playing.prepare({ motion: recovered.motion }));
    const restored = prepared.value;
    stages.restoredPrepareMs = prepared.timing.wallMs;
    const readRestored: typeof read = (capture, kind, account) =>
      sampleSession(start, end, props => ({
        // The archive stores motion and report. The live loads require the original schedule.
        motion: restored.value.read(props),
      }), capture, kind, seeks, account);
    const archive = observe(() => {
      trace.record("archive", { ...restored, value: restored.value !== null });
      const offset = trace.reads("archive").length;
      const hash = readRestored(trace, "archive", (_, ms) => { stages.restoredReadMs += ms; });
      const samples = trace.reads("archive").slice(offset);
      const expected = trace.reads("reader");
      assert.equal(samples.length, expected.length);
      for (const [index, row] of samples.entries()) {
        const { second, side, value: { motion } } = JSON.parse(expected[index]!);
        assert.deepEqual(JSON.parse(row), { second, side, value: { motion } },
          "The restored motion changed sample " + index);
      }
      return { read: readRestored, hash, samples };
    });
    observationMs -= stages.restoredReadMs;
    return { result, outputHash, timing, stages, readerHash, findings, observationMs, read, archive };
  }
  return { result, outputHash, timing, stages, readerHash, findings, observationMs, read };
}
