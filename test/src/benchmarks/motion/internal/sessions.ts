import type { IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { closeSession } from "./closeSession.ts";
import { compareSessions } from "./compareSessions.ts";
import { createCast } from "./createCast.ts";
import { digest } from "./digest.ts";
import { keptBytes } from "./keptBytes.ts";
import { loadCast } from "./loadCast.ts";
import { measure } from "./measure.ts";
import { sessionCounts } from "./sessionCounts.ts";
import { sessionTrace } from "./sessionTrace.ts";

interface ISource extends loadCast.ISource {
  sessionStage(input: string): IAutoMovieStaging;
  sessionTrials(
    input: "squat" | "slides" | "slides-report" | "slides-play" | "slides-held",
    trace?: (kind: string, value: unknown) => void,
  ): {
    stage: unknown;
    run(): { answer: unknown; calls: Readonly<Record<string, number>> };
  };
}

const SCENES = [
  "limb", "person", "squat", "slides", "slides-report", "slides-play", "slides-held", "hold", "wait", "stick", "solid",
  "still8", "still32", "still128", "limb-return", "person-return",
] as const;

function isTrial(scene: string): scene is Parameters<ISource["sessionTrials"]>[0] {
  return scene === "squat" || scene === "slides" || scene === "slides-report" ||
    scene === "slides-play" || scene === "slides-held";
}

function editsOf(scene: string): readonly number[] {
  if (scene === "person-return") return [1.01];
  if (scene === "limb-return") return [0.16];
  if (scene === "person") return [1.01, 1.02, 1.03, 1.04, 1.05];
  return scene === "limb" ? [0.15, 0.17, 0.16, 0.151, 0.171, 0.161, 0.152, 0.172] : [];
}

function labelOf(scene: string, value: number, index: number): string {
  return (scene === "limb" && index < 3 ? "warmup-" : "edit-") + value;
}

/**
 * A single workload for the two movement owners and their compiler consumer.
 * Each row times one request. Hashing, retained-reader checks and collection
 * happen outside the timed work. Use --owner-counts separately for calls.
 */
export const sessions: IMotionWorkload<ISource> = {
  name: "sessions",
  exact: true,
  inputs: [{ scene: SCENES }],
  cases({ scene }) {
    assert(scene && SCENES.some((one) => one === scene), "Unknown session scene");
    if (isTrial(scene)) return ["cold"];
    return [
      "cold", "repeat",
      ...editsOf(scene).map((value, index) => labelOf(scene, value, index)),
      "undo", "missing", "return",
    ];
  },
  load(read) {
    const source = loadCast(read);
    return {
      ...source,
      sessionStage: read<Pick<ISource, "sessionStage">>("@automovie/compiler").sessionStage,
      sessionTrials: read<Pick<ISource, "sessionTrials">>("@automovie/kinematics").sessionTrials,
    };
  },
  required: () => ["outputHash", "timing"],
  compare: compareSessions,
  async run(source, { input: { scene }, observe, report, workSinceLast, enter }) {
    assert(scene && SCENES.some((one) => one === scene), "Unknown session scene");
    const counted = observe !== undefined;
    if (isTrial(scene)) {
      enter?.("cold");
      const trace = counted ? sessionTrace() : undefined;
      const { stage, run } = source.sessionTrials(scene, trace?.record);
      const inputHash = digest(stage);
      const before = keptBytes();
      workSinceLast?.();
      const { value: { value, timing }, calls } = await sessionCounts(counted, () => measure(run));
      const outputHash = digest(value.answer);
      report({
        case: "cold", outcome: "measured", inputHash, outputHash, timing,
        calls, work: workSinceLast?.(), direct: value.calls, openBytes: keptBytes() - before, rss: process.memoryUsage().rss,
        ...(trace && { trace: trace.finish(value.answer, outputHash, value.calls) }),
      });
      return;
    }
    const before = keptBytes();
    const compiler = new source.compiler.AutoMovieCompiler(observe && { observe });
    let checkReader: (() => string) | undefined;
    let original: string | undefined;
    let originalSample: string | undefined;
    let openBytes = 0;
    const rows: IMotionWorkload.IReport[] = [];
    let failure: { cause: unknown } | undefined;
    try {
      const first = scene.startsWith("person") || scene === "wait"
        ? createCast(compiler, source, "person", 1).staging
        : source.sessionStage(scene);
      const initial: IAutoMovieStaging = scene === "wait" ? {
        ...first, statements: [...first.statements, {
          type: "instant", id: "passes", at: { type: "event", that: {
            type: "within", within: { least: 0.6 }, measure: {
              type: "distance", from: { type: "world" }, to: { type: "body", body: "person-0" }, along: { x: 0, y: 0, z: 1 },
            },
          } },
        }],
      } : first;
      const edits = editsOf(scene);
      await issue("cold", initial);
      await issue("repeat", () => structuredClone(initial));
      for (const [i, number] of edits.entries())
        await issue(labelOf(scene, number, i), () => change(initial, number, scene.startsWith("person")));
      await issue("undo", initial);
      await issue("missing", { ...initial, end: { type: "instant", id: "missing-end" } });
      await issue("return", initial);
      openBytes = keptBytes() - before;

      async function issue(label: string, input: IAutoMovieStaging | (() => IAutoMovieStaging)): Promise<void> {
        enter?.(label);
        const staging = typeof input === "function" ? input() : input;
        const inputHash = digest(staging);
        workSinceLast?.();
        const { value: { value: result, timing }, calls } = await sessionCounts(counted,
          () => measure(() => compiler.staging.motion({ staging })));
        const work = workSinceLast?.();
        const outputHash = digest(result);
        if (label === "missing") assert(!result.success);
        else assert(result.value);
        let readerHash: string | undefined;
        if (result.value) {
          const { value: reader } = source.kinematics.AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value });
          const { start, end } = result.value.interval;
          const sample = () => digest([end, start, (end + start) / 2].flatMap((second) =>
            (["left", "right"] as const).map((side) => reader.read({ second, side, rates: true }))));
          readerHash = sample();
          if (label === "cold") {
            original = outputHash;
            originalSample = readerHash;
            checkReader = sample;
          }
        }
        if (["repeat", "undo", "return"].includes(label)) assert.equal(outputHash, original);
        if (checkReader) assert.equal(checkReader(), originalSample);
        rows.push({ case: label, outcome: "measured", inputHash, outputHash, timing, calls, work, readerHash,
          findings: [...(result.success ? [] : result.errors), ...(result.warnings ?? [])],
          rss: process.memoryUsage().rss });
      }
      enter?.(null);
    } catch (cause) {
      failure = { cause };
    } finally {
      closeSession(compiler, failure);
    }
    if (checkReader) assert.equal(checkReader(), originalSample);
    checkReader = undefined;
    const closedBytes = keptBytes() - before;
    for (const row of rows) report({ ...row, retainedReaderHash: originalSample, sessionHeapDelta: { openBytes, closedBytes } });
  },
};

function change(staging: IAutoMovieStaging, value: number, person: boolean): IAutoMovieStaging {
  if (!person) {
    const parts = JSON.stringify(staging).split('"value":0.14');
    assert.equal(parts.length, 4);
    return JSON.parse(parts.slice(0, 3).join('"value":0.14') + '"value":' + value + parts[3]);
  }
  const declarations = staging.statements.map((one) => JSON.stringify(one));
  let last = declarations.length - 1;
  while (last >= 0 && !/"value":0\.\d+/u.test(declarations[last]!)) --last;
  assert(last >= 0);
  const edited: IAutoMovieStagingStatement = JSON.parse(declarations[last]!.replace(
    /"value":(0\.\d+)/u, (_, old: string) => '"value":' + Number(old) * value,
  ));
  return { ...staging, statements: staging.statements.map((one, index) => index === last ? edited : one) };
}
