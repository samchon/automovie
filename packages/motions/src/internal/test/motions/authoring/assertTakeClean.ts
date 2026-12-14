import assert from "node:assert/strict";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";
import { AutoMovieMotionHumanVerdicts } from "../../../../index";

/**
 * Assert that a take passes the shipped verdict report at the film rate: the
 * checks a viewer would show, read from the displayed performance.
 *
 * The report is read over the windows where some performer acts, each action
 * widened by a margin, so long stretches of standing still are not read frame
 * by frame; a still stand shows nothing the report would fault.
 *
 * @param label What the take is, for the failure message.
 * @param take The placed performance.
 */
export function assertTakeClean(
  label: string,
  take: IAutoMovieMotionHumanPerformance.IView,
): void {
  const acting: IWindow[] = take.performers
    .flatMap(
      (
        performer: IAutoMovieMotionHumanPerformer,
      ): readonly IAutoMovieMotionHumanSegment[] =>
        take.segments(performer.subject),
    )
    .filter(
      (segment: IAutoMovieMotionHumanSegment): boolean =>
        segment.name !== "stand",
    )
    .map(
      (segment: IAutoMovieMotionHumanSegment): IWindow => ({
        start: Math.max(0, segment.entryTime - MARGIN),
        end: Math.min(take.end, segment.end + MARGIN),
      }),
    )
    .sort((a: IWindow, b: IWindow): number => a.start - b.start);
  assert.ok(acting.length > 0, `${label} must play at least one action`);
  const windows: IWindow[] = [];
  for (const window of acting) {
    const last: IWindow | undefined = windows.at(-1);
    if (last !== undefined && window.start <= last.end)
      last.end = Math.max(last.end, window.end);
    else windows.push({ ...window });
  }
  const faults: string[] = windows.flatMap((window: IWindow): string[] => {
    const report: IAutoMovieMotionHumanVerdicts.IReport =
      AutoMovieMotionHumanVerdicts.read(take, 24, window);
    return report.clean ? [] : [AutoMovieMotionHumanVerdicts.describe(report)];
  });
  assert.ok(faults.length === 0, `${label} passes the take verdicts: ${faults.length === 0 ? "clean" : faults.join("; ")}`);
}

/** One film window the verdicts read. */
interface IWindow {
  /** First film second. */
  start: number;

  /** Last film second. */
  end: number;
}

/**
 * Seconds read on each side of an action, more than two 24 Hz frames so
 * adjacent windows overlap as the report requires.
 */
const MARGIN: number = 0.1;
