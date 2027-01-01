import type * as Compiler from "@automovie/compiler";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieStaging,
  IAutoMovieStagingReport,
} from "@automovie/interface";
import type * as Kinematics from "@automovie/kinematics";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import type { IMotionStage } from "../stages/IMotionStage.ts";
import { digest } from "./digest.ts";
import { keptBytes } from "./keptBytes.ts";
import { measure } from "./measure.ts";
import { measureFrames } from "./measureFrames.ts";
import { playbackTimes } from "./playbackTimes.ts";
import { stringifyObservation } from "./stringifyObservation.ts";
import { verifySeekOrder } from "./verifySeekOrder.ts";
import { withCompiler } from "./withCompiler.ts";

/** Frames per second of the timed playback. */
const FPS = 60;

/** The most declared seconds compared. A larger staging is read at fewer seconds, never in fewer bodies. */
const INSTANTS = 48;

/**
 * Time the compilation and the reading of one staging, whatever plays in it, and hash
 * everything it says.
 *
 * It is compiled in a new session, once more unchanged, with its edit and back again. The hash
 * covers the report, every declared moment, relation and event, and at each compared
 * second all links, joints and loose points of every body. It is taken apart from the timed
 * reads. What is not as declared stands in `findings`, and the motion is measured all the same.
 * `kept` holds the bytes that the session has added at its end, and those that stay once it is closed.
 */
export function measureStaging(
  { source, seed, observe, stage, progress }: measureStaging.IProps,
): IMotionWorkload.IReport {
  progress?.("setup");
  const before: number = keptBytes();
  let openBytes: number = 0;
  const report: IMotionWorkload.IReport = withCompiler(source.compiler, (
    compiler: Compiler.AutoMovieCompiler,
  ): IMotionWorkload.IReport => {
    // An older version has no stagings.
    if ((compiler as Partial<Compiler.AutoMovieCompiler>).staging === undefined)
      return { outcome: "unsupported", reason: "the compiler compiles no staging" };
    progress?.("declare");
    const staged: IMotionStage = stage(compiler);
    progress?.("inputHash");
    const inputHash: string = digest(staged);
    function compile(phase: string, staging: IAutoMovieStaging): IPrepared {
      const start = performance.now();
      const compiled = compiler.staging.compile({ staging });
      const compileMs = performance.now() - start;
      const findings: unknown[] = [...(compiled.success ? [] : compiled.errors), ...(compiled.warnings ?? [])];
      if (compiled.value === null) return { played: null, findings, compileMs };
      const { motion, report } = compiled.value;
      progress?.(phase + ".reader");
      const readerStart = performance.now();
      const reader = source.kinematics.AutoMovieKinematicsMotionPlaying.prepare({ motion });
      const readerMs = performance.now() - readerStart;
      if (!reader.success)
        return { played: null, findings: [...findings, ...reader.errors, ...(reader.warnings ?? [])], compileMs, readerMs };
      if (reader.warnings) findings.push(...reader.warnings);
      return { played: { motion, report, read: (
        second: number,
      ): IAutoMovieStagedSample => reader.value.read({ second }) }, findings, compileMs, readerMs };
    }
    function prepare(phase: string, staging: IAutoMovieStaging) {
      progress?.(phase + ".compile");
      const { value, timing } = measure(() => compile(phase, staging));
      const { compileMs, readerMs } = value;
      const request = { ...timing, compileMs, readerMs };
      progress?.(phase + ".timing.observed", JSON.stringify(request));
      return { value, timing: request };
    }
    const cold = prepare("firstPrepare", staged.staging);
    progress?.("firstPrepare.findings", stringifyObservation(cold.value.findings));
    const warm = prepare("repeatPrepare", staged.staging);
    progress?.("repeatPrepare.findings", stringifyObservation(warm.value.findings));
    progress?.("checkRepeat");
    const { played, findings } = warm.value;
    if (played === null || cold.value.played === null)
      return {
        outcome: "refused", inputHash,
        errors: [...cold.value.findings, ...findings],
        cold: cold.value.findings, repeat: findings,
      };
    const { motion, read } = played;
    assert.equal(motion.digest, cold.value.played.motion.digest);
    assert.deepEqual(cold.value.findings, findings);
    const { end }: IAutoMovieStagedMotion["interval"] = motion.interval;
    progress?.("sample");
    const sample: measureFrames.IFrameTiming = measureFrames(read, playbackTimes(end, FPS));
    progress?.("verify");
    const verify: measure.IMeasured<string> = measure((): string => hashOf(played, seed, "verify", progress));
    const { edited } = staged;
    const edit = edited === undefined ? null : prepare("edit", edited);
    if (edit) progress?.("edit.findings", stringifyObservation(edit.value.findings));
    const revert = edit && prepare("revert", staged.staging);
    if (revert) progress?.("revert.findings", stringifyObservation(revert.value.findings));
    progress?.("checkRevert");
    if (revert !== null) {
      assert.equal(revert.value.played?.motion.digest, motion.digest);
      assert.deepEqual(revert.value.findings, findings);
    }
    progress?.("verifyEdit");
    const editHash: string | null = edit && (edit.value.played === null
      ? digest(edit.value.findings)
      : hashOf(edit.value.played, seed, "verifyEdit", progress));
    progress?.("teardown");
    openBytes = keptBytes() - before;
    return {
      outcome: "measured",
      inputHash,
      outputHash: verify.value,
      findingsHash: digest([cold.value.findings, findings, edit?.value.findings, revert?.value.findings]),
      fps: FPS,
      duration: end,
      subjects: motion.bodies.length,
      firstPrepare: cold.timing,
      repeatPrepare: warm.timing,
      ...(edit && { edit: edit.timing, editHash, editFindings: edit.value.findings }),
      ...(revert && { revert: revert.timing, revertFindings: revert.value.findings }),
      sample,
      verify: verify.timing,
      ...(findings.length === 0 ? {} : { findings }),
    };
  }, observe);
  progress?.("closed");
  return report.outcome === "measured"
    ? { ...report, kept: { openBytes, closedBytes: keptBytes() - before } }
    : report;
}

interface IPrepared {
  /** Wall times of the SDK calls alone. A refused compilation may have no reader. */
  readonly compileMs: number;
  readonly readerMs?: number;

  /** `null`, there is nothing to draw. */
  readonly played: IPlayed | null;

  /** What is not as declared. */
  readonly findings: readonly unknown[];
}

interface IPlayed {
  readonly motion: IAutoMovieStagedMotion;
  readonly report: IAutoMovieStagingReport;
  readonly read: (second: number) => IAutoMovieStagedSample;
}

/** What {@link measureStaging} takes. */
export declare namespace measureStaging {
  /** The packages of the version under test that compile and read a staging. */
  export interface ISource {
    readonly compiler: typeof Compiler;
    readonly kinematics: typeof Kinematics;
  }

  /** One staging to measure. */
  export interface IProps {
    readonly source: ISource;

    /** Seed of the order in which the seconds are read again. */
    readonly seed: number;

    /** Hears the work of the session, when somebody counts it. */
    readonly observe: IMotionWorkload.ITrial["observe"];
    readonly progress?: IMotionWorkload.ITrial["progress"];

    /** Submit everything that the staging names to the session, and declare it. */
    readonly stage: (compiler: Compiler.AutoMovieCompiler) => IMotionStage;
  }
}

/** The digest of everything that a motion says, read in several orders. */
function hashOf(
  { motion, report, read }: IPlayed,
  seed: number,
  phase: string,
  progress: IMotionWorkload.ITrial["progress"],
): string {
  const { instants, relations, events, interval } = motion;
  return digest([
    { report, instants, relations, events },
    verifySeekOrder(
      (second: number): string => digest(read(second).bodies.map(stateOf)),
      interval.end,
      spread(
        instants.flatMap(({ second }): number[] =>
          second === null ? [] : [second],
        ),
      ),
      seed,
      progress && ((order, count) => progress(phase + "." + order, count + " reads")),
    ),
  ]);
}

/** The digests of everything that a body shows at a second. */
function stateOf(body: IAutoMovieStagedSampleBody): unknown {
  return body.type === "present"
    ? [digest(body.frames), digest(body.values), body.loose.map(digest)]
    : body.type;
}

/** At most {@link INSTANTS} of the seconds, evenly through their order. */
function spread(seconds: readonly number[]): number[] {
  const distinct: number[] = [...new Set(seconds)].sort(
    (a: number, b: number): number => a - b,
  );
  if (distinct.length <= INSTANTS) return distinct;
  return Array.from({ length: INSTANTS }, (_: unknown, index: number): number =>
    distinct[Math.round(index * (distinct.length - 1) / (INSTANTS - 1))]!);
}
