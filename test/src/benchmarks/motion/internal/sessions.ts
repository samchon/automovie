import type { AutoMovieCompiler } from "@automovie/compiler";
import type * as Geometry from "@automovie/geometry";
import type { IAutoMovieCompilerSharedStore, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";
import { closeSession } from "./closeSession.ts";
import { compareSessions } from "./compareSessions.ts";
import { createCast } from "./createCast.ts";
import { digest } from "./digest.ts";
import { editSession } from "./editSession.ts";
import { isSessionTrial } from "./isSessionTrial.ts";
import { keepSessionReaders } from "./keepSessionReaders.ts";
import { keptBytes } from "./keptBytes.ts";
import { loadCast } from "./loadCast.ts";
import { measure } from "./measure.ts";
import { readSession } from "./readSession.ts";
import { sessionCounts } from "./sessionCounts.ts";
import { sessionParity } from "./sessionParity.ts";
import { sessionRequests } from "./sessionRequests.ts";
import { sessionTrace } from "./sessionTrace.ts";

interface ISource extends loadCast.ISource {
  knot: typeof Geometry.AutoMovieGeometryCubicPieceOperations.curveKnotSecond;
  sessionStage(input: string): IAutoMovieStaging;
  sessionTrials(
    input: isSessionTrial.Scene,
    trace?: (kind: string, value: unknown) => void,
  ): {
    stage: unknown;
    run(): { answer: unknown; calls: Readonly<Record<string, number>> };
  };
}

const SCENES = [
  "limb", "person", "squat", "slides", "slides-report", "slides-play", "slides-held", "hold", "wait", "stick", "solid",
  "still8", "still32", "still128", "limb-return", "person-return", "dog",
];

/** Keep the measured source and all declarations that a named body reads together. */
function fixture(compiler: AutoMovieCompiler, source: ISource, scene: string): IMotionStage {
  if (scene === "dog") return createCast(compiler, source, "dog", 1);
  if (scene !== "wait" && !scene.startsWith("person"))
    return { staging: source.sessionStage(scene), declarations: [] };
  const cast = createCast(compiler, source, "person", 1);
  if (scene !== "wait") return cast;
  return { ...cast, staging: {
    ...cast.staging, statements: [...cast.staging.statements, {
      type: "instant", id: "passes", at: { type: "event", that: {
        type: "within", within: { least: 0.6 }, measure: {
          type: "distance", from: { type: "world" }, to: { type: "body", body: "person-0" }, along: { x: 0, y: 0, z: 1 },
        },
      } },
    }],
  } };
}

/** Compare public observations before judging work. Only counted bundles contain solver probes. */
export const sessions: IMotionWorkload<ISource> = {
  name: "sessions",
  exact: true,
  inputs: [{ scene: SCENES }],
  cases({ scene }) {
    assert(scene && SCENES.includes(scene), "Unknown session scene");
    return isSessionTrial(scene) ? ["cold"] : sessionRequests(scene).flatMap(batch => batch.requests.map(one => one.label));
  },
  load(read) {
    return {
      ...loadCast(read),
      knot: read<typeof Geometry>("@automovie/geometry").AutoMovieGeometryCubicPieceOperations.curveKnotSecond,
      sessionStage: read<Pick<ISource, "sessionStage">>("@automovie/compiler").sessionStage,
      sessionTrials: read<Pick<ISource, "sessionTrials">>("@automovie/kinematics").sessionTrials,
    };
  },
  required(row) {
    const scene = row.input.scene;
    const last = scene && !isSessionTrial(scene) &&
      sessionRequests(scene).some(batch => batch.requests.at(-1)?.label === row.case);
    return ["outputHash", "timing", "trace", ...(last ? ["closed"] : [])];
  },
  comparesRowsOnly: true,
  compare: (base, head) => compareSessions(base, head),
  async run(source, trial) {
    const { input, observe, report, workSinceLast, enter, progress } = trial;
    const { scene } = input;
    assert(scene && SCENES.includes(scene), "Unknown session scene");
    const counted = observe !== undefined;
    progress?.("setup");
    if (isSessionTrial(scene)) {
      enter?.("cold");
      progress?.("fixture", "cold");
      const trace = sessionTrace();
      const before = keptBytes();
      const setup = measure(() => source.sessionTrials(scene, counted ? trace.record : undefined));
      const { stage, run } = setup.value;
      trace.record("input", stage);
      const inputHash = digest(stage);
      const setupWork = workSinceLast?.();
      progress?.("request", "cold");
      const { value: { value, timing }, calls } = await sessionCounts(counted, () =>
        counted ? trace.during(() => measure(run)) : measure(run));
      progress?.("answered", "cold");
      const outputHash = digest(value.answer);
      const work = workSinceLast?.();
      report({
        case: "cold", outcome: "measured", inputHash, outputHash, timing, setup: setup.timing,
        storeState: "cold", calls, work, setupWork, direct: value.calls,
        setupMs: setup.timing.wallMs, throughDeliveryMs: setup.timing.wallMs + timing.wallMs,
        openBytes: keptBytes() - before, rss: process.memoryUsage().rss,
        processPeakRssBytes: process.resourceUsage().maxRSS * 1024,
        trace: trace.finish(value.answer, outputHash, counted ? value.calls : {}, work),
      });
      return;
    }

    const controls = new Map<string, IMotionRow>();
    const Compiler = source.compiler.AutoMovieCompiler;
    let shared: IAutoMovieCompilerSharedStore | undefined;
    try {
      for (const { requests, state } of sessionRequests(scene)) {
        const named = state !== "cold" && state !== "evicted" && state !== "restored";
        const before = keptBytes();
        const start = measure(() => {
          if (state === "populate" || state === "disabled") {
            shared = Compiler.createSharedStore({ version: "session-invariants-v1", ...(state === "disabled" && { capacity: 0 }) });
            assert.equal(shared.version, "session-invariants-v1");
            assert.equal(shared.size, 0);
            assert.equal(shared.bytes, 0);
            if (state === "disabled") assert.equal(shared.capacity, 0);
          }
          if (state === "closed") {
            assert(shared);
            shared.close();
            assert.equal(shared.bytes, 0);
            assert.equal(shared.size, 0);
          }
          return new Compiler({
            ...(observe && { observe }),
            ...(state === "evicted" && { capacity: 0 }),
            ...(shared && state !== "restored" && {
              shared, identity: () => ({
                productionDigest: "session", compilerDigest: state === "mismatch" ? "other" : "current",
                runtime: process.version, platform: process.platform, architecture: process.arch,
              }),
            }),
          });
        });
        const compiler = start.value;
        let failure: { cause: unknown } | undefined;
        let first: IMotionRow | undefined;
        const readers = keepSessionReaders();
        let openBytes = 0;
        let releaseMs = 0;
        const rows: IMotionRow[] = [];
        try {
          const setup = measure(() => fixture(compiler, source, scene));
          const { staging: initial, declarations } = setup.value;
          for (const [index, { label, value }] of requests.entries()) {
            enter?.(label);
            progress?.("prepare", label);
            const edit = measure(() => label === "repeat" || label.endsWith("warm-a")
              ? structuredClone(initial) : editSession(initial, scene, value, source.sdkTrot));
            const staging = edit.value;
            const trace = sessionTrace();
            const given = { declarations, staging, named };
            trace.record("input", given);
            const inputHash = digest(given);
            progress?.("request", label);
            const play = () => measure(() => readSession(source, source.knot, compiler, staging, value, state, trace, named, index === 0));
            const { value: delivered, calls } = await sessionCounts(counted, () => counted ? trace.during(play) : play());
            const { result, outputHash, timing, findings, readerHash, stages, observationMs } = delivered.value;
            progress?.("answered", label);
            readers.hold(label, delivered.value, trace);
            const retainedReaderHash = readers.retained(trace, ms => { stages.retainedReadMs += ms; });
            const work = workSinceLast?.();
            const parity = work && scene.startsWith("limb") ? sessionParity(label, state, work) : [];
            if (state === "disabled" || state === "closed") {
              assert.equal(shared?.size, 0);
              assert.equal(shared?.bytes, 0);
            }
            if (state === "populate" || state === "shared")
              assert(shared && shared.size > 0 && shared.bytes > 0 && shared.bytes <= shared.capacity);
            const setupMs = index === 0 ? start.timing.wallMs + setup.timing.wallMs : 0;
            const row: IMotionRow = {
              workload: "sessions", input, case: label, outcome: "measured", inputHash, outputHash,
              timing, stages, setupMs, editInputMs: edit.timing.wallMs,
              observationMs,
              throughDeliveryMs: setupMs + edit.timing.wallMs + delivered.timing.wallMs - observationMs,
              storeState: state === "cold" && index ? "retained" : state,
              sharedBytes: state === "restored" ? 0 : shared?.bytes ?? 0,
              sharedEntries: state === "restored" ? 0 : shared?.size ?? 0,
              calls, work, findings, parity,
              ...(readerHash !== undefined && { readerHash }),
              ...(retainedReaderHash !== undefined && { retainedReaderHash }),
              trace: trace.finish(result, outputHash, {}, work),
              rss: process.memoryUsage().rss, processPeakRssBytes: process.resourceUsage().maxRSS * 1024,
            };
            const key = (named ? "declared/" : "inline/") + value;
            const reference = controls.get(key);
            if (reference) parity.push(...compareSessions(reference, row, "fresh"));
            else controls.set(key, row);
            if (value === "other")
              parity.push(...compareSessions(controls.get("inline/first")!, row, "reader"));
            first ??= row;
            if (retainedReaderHash !== undefined) parity.push(...compareSessions(first, row, "retained"));
            rows.push(row);
            progress?.("recorded", label);
          }
          enter?.(null);
          openBytes = keptBytes() - before;
        } catch (cause) {
          failure = { cause };
        } finally {
          progress?.("teardown");
          releaseMs = measure(() => closeSession(compiler, failure)).timing.wallMs;
        }
        const releaseWork = workSinceLast?.();
        if (releaseWork) assert.equal(releaseWork["store.retainedBytes"], 0, "The closed session must release its answers");
        const closed = sessionTrace();
        let closedReadMs = 0;
        const heldBytes = keptBytes() - before;
        const samples = readers.closed(closed, ms => { closedReadMs += ms; });
        const final = closed.finish(samples, digest(samples), {});
        progress?.("closed");
        const closedBytes = keptBytes() - before;
        const last = rows.at(-1)!;
        for (const row of rows) report({
          ...row, sessionHeapDelta: { openBytes, heldBytes, closedBytes },
          ...(row === last && {
            closed: final, releaseMs, releaseWork, closedReadMs,
            throughReleaseMs: Number(row.throughDeliveryMs) + releaseMs,
          }),
        });
      }
    } finally {
      shared?.close();
      if (shared) {
        assert.equal(shared.size, 0);
        assert.equal(shared.bytes, 0);
      }
    }
  },
};
