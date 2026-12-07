import type {
  IAutoMovieCaptureFindingDiff,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { sameInspectionShotClock } from "../inspection-identity/sameInspectionShotClock";
import type { ICaptureFindingUncovered } from "./ICaptureFindingUncovered";
import { captureFindingEpisodeExtent } from "./captureFindingEpisodeExtent";
import { captureFindingGridInterval } from "./captureFindingGridInterval";
import { sameCaptureOutputGrid } from "./sameCaptureOutputGrid";
import { sameRecordedCaptureSample } from "./sameRecordedCaptureSample";

/**
 * Match an episode's concrete sampled frames, preserving the temporal bounds of
 * an exact witness that differs from the enclosing sample.
 */
export function uncoveredCaptureFindingEpisode(
  ranges: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[],
  episode: IAutoMovieInspectionDiagnostics.IEpisode,
): ICaptureFindingUncovered | undefined {
  if (
    episode.sampledShotClock === false ||
    [episode.first.time, episode.worst.time].some(
      (time: IAutoMovieInspectionDiagnostics.ITime): boolean =>
        time.shot !== undefined && !sameInspectionShotClock(time, episode.last),
    )
  )
    return {
      cause: "not-sampled",
      uncovered: [captureFindingEpisodeExtent(episode)],
    };

  const from: number = Math.min(
    episode.first.time.filmTime,
    episode.last.filmTime,
  );
  const to: number = Math.max(
    episode.first.time.filmTime,
    episode.last.filmTime,
  );
  const last: number | undefined = episode.last.outputFrame;
  const first: number | undefined =
    last === undefined ? undefined : last - episode.samples + 1;
  const knowEpisodeClock: boolean =
    episode.sampledShotClock === true || episode.samples === 1;
  const canSplit: boolean =
    knowEpisodeClock &&
    first !== undefined &&
    last !== undefined &&
    last > 0 &&
    episode.first.finding.witness.time === undefined &&
    episode.worst.finding.witness.time === undefined &&
    episode.first.time.outputFrame === first &&
    sameCaptureOutputGrid(episode.first.time, episode.last);
  const uncovered: IAutoMovieInspectionDiagnostics.IInterval[] = [];
  let through: number = first === undefined ? -1 : first - 1;
  let open: IAutoMovieCaptureFindingDiff.Cause | undefined;
  for (const range of ranges) {
    const status:
      | "checked"
      | IAutoMovieInspectionDiagnostics.IUnperformedCoverage["type"] = range
      .coverage.success
      ? "checked"
      : range.coverage.type;
    if (range.last.filmTime < from || to < range.first.filmTime) continue;

    // A recorded sample can match independently of the surrounding rate.
    if (
      episode.samples === 1 &&
      from === to &&
      (sameRecordedCaptureSample(range.first, episode.last) ||
        sameRecordedCaptureSample(range.last, episode.last))
    ) {
      if (status === "checked") return undefined;
      open ??= status;
      continue;
    }

    const startFrame: number | undefined = range.first.outputFrame;
    const endFrame: number | undefined = range.last.outputFrame;
    if (
      first === undefined ||
      last === undefined ||
      startFrame === undefined ||
      endFrame === undefined ||
      endFrame < first ||
      last < startFrame ||
      !knowEpisodeClock ||
      (range.sampledShotClock !== true && range.samples > 2) ||
      !sameInspectionShotClock(range.first, episode.last) ||
      !sameInspectionShotClock(range.last, episode.last) ||
      !sameCaptureOutputGrid(range.first, episode.last) ||
      !sameCaptureOutputGrid(range.last, episode.last) ||
      (episode.first.finding.witness.time === undefined &&
        !sameCaptureOutputGrid(episode.first.time, episode.last)) ||
      (range.first.filmTime === episode.last.filmTime &&
        !sameRecordedCaptureSample(range.first, episode.last)) ||
      (range.last.filmTime === episode.last.filmTime &&
        !sameRecordedCaptureSample(range.last, episode.last))
    )
      continue;
    if (status !== "checked") {
      open ??= status;
      continue;
    }
    if (
      through < endFrame &&
      ((canSplit && through + 1 < startFrame) ||
        (startFrame <= through + 1 &&
          (first <= through || range.first.filmTime <= from)))
    ) {
      if (through + 1 < startFrame)
        uncovered.push(
          captureFindingGridInterval(episode.last, through + 1, startFrame - 1),
        );
      through = endFrame;
      if (
        uncovered.length === 0 &&
        last <= through &&
        to <= range.last.filmTime
      )
        return undefined;
    }
  }
  if (canSplit && last !== undefined && through < last)
    uncovered.push(captureFindingGridInterval(episode.last, through + 1, last));
  return {
    cause: open ?? "not-sampled",
    uncovered:
      uncovered.length === 0
        ? [captureFindingEpisodeExtent(episode)]
        : uncovered,
  };
}
