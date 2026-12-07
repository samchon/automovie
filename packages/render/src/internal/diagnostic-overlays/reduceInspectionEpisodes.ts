import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { isBlockingInspectionFinding } from "../delivery-verification/isBlockingInspectionFinding";
import { isUnresolvedRequiredCoverage } from "../delivery-verification/isUnresolvedRequiredCoverage";
import { sameInspectionShotClock } from "../inspection-identity/sameInspectionShotClock";
import type { IMutableCoverage } from "./IMutableCoverage";
import type { IMutableEpisode } from "./IMutableEpisode";
import type { IOpenScope } from "./IOpenScope";
import { appendCoverage } from "./appendCoverage";
import { appendEpisodes } from "./appendEpisodes";

/**
 * Group ordered scene observations into episodes and coalesce their coverage.
 *
 * A repeat of the same scoped sample must carry the same serialized packet.
 * It counts once, even when several capture cells draw it. Only consecutive
 * output indices within one continuity occurrence can extend a range.
 *
 * @param packets Packets in nondecreasing film time for one inspection run.
 *   The producers supply every expected obligation within the visited
 *   samples.
 * @param expectedOutputFrames Size of the zero-based delivery frame schedule
 *   when the run must cover it. Sparse capture can omit it.
 * @returns The first and worst witnesses, observed coverage ranges and
 *   independent delivery gate facts.
 */
export function reduceInspectionEpisodes(
  packets: Iterable<IAutoMovieInspectionDiagnostics>,
  expectedOutputFrames?: number,
): IAutoMovieInspectionDiagnostics.IAudit {
  if (expectedOutputFrames !== undefined && expectedOutputFrames < 1)
    throw new Error(
      "Expected inspection output frames must be a positive integer.",
    );

  const episodes: IMutableEpisode[] = [];
  const coverage: IMutableCoverage[] = [];
  const scopes: Map<string, IOpenScope> = new Map();
  let filmSeconds: number = -Infinity;
  let previousOutputFrame: number = -1;
  let previousOutputSeconds: number = -Infinity;
  let observedOutputFrames: number = 0;
  for (const packet of packets) {
    const { time } = packet;
    if (time.filmTime < 0 || time.filmTime < filmSeconds)
      throw new Error("Inspection samples must be ordered by film seconds.");
    filmSeconds = time.filmTime;

    const frame: number | undefined = time.outputFrame;
    if (frame !== undefined) {
      if (
        frame < 0 ||
        (expectedOutputFrames !== undefined && frame >= expectedOutputFrames)
      )
        throw new Error(
          "Inspection output frame is outside the expected schedule.",
        );
      if (
        frame < previousOutputFrame ||
        (frame === previousOutputFrame &&
          time.filmTime !== previousOutputSeconds) ||
        (frame > previousOutputFrame &&
          time.filmTime === previousOutputSeconds)
      )
        throw new Error(
          "Inspection output indices must agree with the film clock.",
        );
      if (frame !== previousOutputFrame) {
        ++observedOutputFrames;
        previousOutputFrame = frame;
        previousOutputSeconds = time.filmTime;
      }
    }

    const previous: IOpenScope | undefined = scopes.get(packet.scope);
    const previousTime: IAutoMovieInspectionDiagnostics.ITime | undefined =
      previous?.packet.time;
    if (previousTime?.filmTime === time.filmTime) {
      if (
        previous!.packet !== packet &&
        JSON.stringify(previous!.packet) !== JSON.stringify(packet)
      )
        throw new Error("Repeated inspection sample has conflicting evidence.");
      continue;
    }

    const precedingFrame: number | undefined = previousTime?.outputFrame;

    const adjacent: IOpenScope | undefined =
      previous !== undefined &&
      frame !== undefined &&
      precedingFrame !== undefined &&
      frame === precedingFrame + 1 &&
      sameInspectionShotClock(previous.shotClock, time)
        ? previous
        : undefined;
    const checked: Map<string, IMutableCoverage> = appendCoverage(
      packet,
      adjacent,
      coverage,
    );
    scopes.set(packet.scope, {
      packet,
      shotClock: adjacent?.shotClock ?? time,
      coverage: checked,
      episodes: appendEpisodes(packet, checked, adjacent, episodes),
    });
  }

  return {
    episodes,
    coverage,
    observedOutputFrames,
    ...(expectedOutputFrames === undefined ? {} : { expectedOutputFrames }),
    hasBlockingFinding: episodes.some(({ worst }: IMutableEpisode): boolean =>
      isBlockingInspectionFinding(worst.finding),
    ),
    unresolvedRequiredCoverage:
      (expectedOutputFrames !== undefined &&
        observedOutputFrames !== expectedOutputFrames) ||
      coverage.some(({ coverage: row }: IMutableCoverage): boolean =>
        isUnresolvedRequiredCoverage(row),
      ),
  };
}
