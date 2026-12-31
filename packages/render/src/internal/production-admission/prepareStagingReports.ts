import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionReader,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import { listStagedPlays } from "../production-scheduling/listStagedPlays";
import type { IReadDiagnostics } from "./IReadDiagnostics";
import type { IStagingMiss } from "./IStagingMiss";
import { listStagingMisses } from "./listStagingMisses";
import { prepareIntervalReader } from "./prepareIntervalReader";
import { projectPlaySecond } from "./projectPlaySecond";

/**
 * Show what each staging of a film did not reach at the pictures that it concerns.
 *
 * Every play tells it on its own trim and rate, so a shot that plays twice tells it
 * twice, and what the cut leaves out is not told. The compiler has already told the
 * author which of these a demand was. The picture is drawn with all of them, so none
 * stops a delivery here.
 */
export function prepareStagingReports(
  production: IAutoMovieProductionReader,
  frameAt: (second: number) => number,
  layout: IAutoMovieProductionReader["layout"] = production.layout,
  staged: ReturnType<typeof listStagedPlays> = listStagedPlays(production, layout),
): IReadDiagnostics {
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  // The reader gives each occurrence a fresh wrapper. Share the description
  // only for the very same motion and report, then project each trim separately.
  const described = staged.size > 1
    ? new Map<
        IAutoMovieStagingCompilation["motion"],
        Map<IAutoMovieStagingCompilation["report"], readonly IStagingMiss[]>
      >()
    : undefined;
  for (const [entryId, { value: compiled }] of staged) {
    let reports = described?.get(compiled.motion);
    let misses = reports?.get(compiled.report);
    if (!misses) {
      misses = listStagingMisses(compiled);
      if (described) {
        if (!reports) described.set(compiled.motion, reports = new Map());
        reports.set(compiled.report, misses);
      }
    }
    const secondOf = (second: number): number | null => projectPlaySecond(
      production,
      entryId,
      compiled.motion.interval,
      second,
    );
    for (
      const [index, { code, bodies, interval, worst, message, remains }] of
      misses.entries()
    ) {
      const seen: IAutoMovieInspectionDiagnostics.IInterval | null = intervalOf(
        interval,
      );
      if (!seen) continue;
      const time: number | null = worst === null ? null : secondOf(worst);
      findings.push({
        check: CHECK,
        key: JSON.stringify([entryId, code, index]),
        code,
        paths: bodies,
        category: "warning",
        blocks: false,
        confidence: "confirmed",
        message,
        witness: {
          ...(time === null ? {} : { time: { filmTime: time } }),
          interval: seen,
          ...(remains ? { measurements: [remains], rank: Number(remains.value) } : {}),
        },
      });
    }
    function intervalOf(
      { start, end }: IStagingMiss["interval"],
    ): IAutoMovieInspectionDiagnostics.IInterval | null {
      const seen: IAutoMovieProductionReader.IProjection | null = production.project(
        entryId,
        { start, end },
      ).value;
      if (seen) return { start: seen.start, end: seen.end };
      const at: number | null = secondOf(start);
      return at === null ? null : { start: at, end: at };
    }
  }
  const read: ReturnType<typeof prepareIntervalReader> = prepareIntervalReader(
    findings,
    frameAt,
  );
  return (filmTime, window, exact) => {
    const shown: readonly IAutoMovieInspectionDiagnostics.IFinding[] = read(
      filmTime,
      window,
      exact,
    );
    return {
      findings: shown,
      coverage: shown.map((
        { check, key, paths },
      ): IAutoMovieInspectionDiagnostics.ICoverage =>
        ({ check, key, paths, required: false, success: true })),
    };
  };
}

const CHECK: string = "staging-report";
