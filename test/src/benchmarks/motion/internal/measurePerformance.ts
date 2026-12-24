import type {
  IAutoMovieError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "./digest.ts";
import { measure } from "./measure.ts";
import { measureFrames } from "./measureFrames.ts";
import { playbackTimes } from "./playbackTimes.ts";
import { verifySeekOrder } from "./verifySeekOrder.ts";

/** Frames per second of the timed playback. */
const FPS = 60;

/** The most cue seconds compared. A larger cast is read at fewer instants, never in fewer channels. */
const INSTANTS = 48;

/**
 * Time the preparation and the reading of one performance, whoever plays in it,
 * and hash everything it says.
 *
 * The hash covers each subject's whole reading with every joint its rig has,
 * each prop's place and joints, and the retained actions, events, contacts,
 * custody, footfalls and interactions. It is taken apart from the timed reads.
 */
export function measurePerformance(
  props: measurePerformance.IProps,
): IMotionWorkload.IReport {
  const { inputHash, prepare } = props;
  const cold: measure.IMeasured<Prepared> = measure(prepare);
  if (!cold.value.success) return refused(props, cold.value);
  const warm: measure.IMeasured<Prepared> = measure(prepare);
  if (!warm.value.success) return refused(props, warm.value);
  const reader: IAutoMoviePerformanceReader = warm.value.value;
  const { end }: IAutoMoviePerformanceReader["interval"] = reader.interval;
  assert.equal(end, cold.value.value.interval.end);
  function read(filmSecond: number): IAutoMoviePerformanceReader.ISample {
    const sample: ReturnType<IAutoMoviePerformanceReader["read"]> = reader.read(
      { filmSecond },
    );
    if (!sample.success) throw new Error(JSON.stringify(sample.errors));
    return sample.value;
  }
  const times: number[] = playbackTimes(end, FPS);
  const sample: measureFrames.IFrameTiming = measureFrames(read, times);
  const { actions, events, cues, custody, contacts, footfalls, interactions } = reader;
  const verify: measure.IMeasured<string> = measure((): string => digest([
    { actions, events, cues, custody, contacts, footfalls, interactions },
    verifySeekOrder(
      (filmSecond: number): string => digest({
        frame: read(filmSecond),
        props: props.props.map((id: string) => ({
          id, place: reader.prop(id, { filmSecond }), pose: reader.propPose(id, { filmSecond }),
        })),
      }),
      end,
      spread([
        ...actions.flatMap((
          { entry, interval }: IAutoMoviePerformanceReader.IAction,
        ): number[] => [entry, interval.end]),
        ...events.map((
          { filmSecond }: IAutoMoviePerformanceReader.IEvent,
        ): number => filmSecond),
      ]),
      props.seed,
    ),
  ]));
  return {
    ...(props.case === undefined ? {} : { case: props.case }),
    outcome: "measured",
    inputHash,
    outputHash: verify.value,
    fps: FPS,
    duration: end,
    subjects: read(0).performers.length,
    firstPrepare: cold.timing,
    repeatPrepare: warm.timing,
    sample,
    verify: verify.timing,
    ...(warm.value.warnings?.length ? { warnings: warm.value.warnings } : {}),
  };
}

type Prepared = IAutoMovieResult<
  IAutoMoviePerformanceReader, IAutoMovieError, IAutoMoviePerformanceReader | null
>;

/** The input of {@link measurePerformance}. */
export declare namespace measurePerformance {
  /** One performance to measure. */
  export interface IProps {
    /** Which of the input's cases this is, when the input gives several. */
    readonly case?: string;

    /** Identity of everything the performance is prepared from. */
    readonly inputHash: string;

    /** Seed of the order in which the seconds are read again. */
    readonly seed: number;

    /** Every prop of the declaration, by id. */
    readonly props: readonly string[];

    /** Prepare the performance. It runs twice, and the times of both runs are kept. */
    readonly prepare: () => Prepared;
  }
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

function refused(
  props: measurePerformance.IProps,
  result: Extract<Prepared, { success: false }>,
): IMotionWorkload.IReport {
  return {
    ...(props.case === undefined ? {} : { case: props.case }),
    outcome: "refused",
    inputHash: props.inputHash,
    errors: result.errors,
    warnings: result.warnings,
  };
}
