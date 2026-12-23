import type { IAutoMovieCompilerFilm, IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IProjectedMotionInterval } from "./IProjectedMotionInterval";
import { appendProjectedIntervals } from "./appendProjectedIntervals";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

/** Present Film's editorial observations at their displayed frames and exact witnesses. */
export function projectAttentionSpans(
  spans: readonly (IAutoMovieCompilerFilm.IAttentionSpan & { readonly clipped?: boolean })[],
  paths: Readonly<Record<string, string>>,
  frameAt: (second: number) => number,
): ReturnType<typeof projectMotionDiagnostics> {
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const intervals = spans.map(({ subject, start, end, point, duration, limit, clipped }, index): IProjectedMotionInterval => {
    const key = JSON.stringify([subject, "attention-pose", index]);
    const finding: IAutoMovieInspectionDiagnostics.IFinding = {
      check: "acting-rhythm",
      key,
      code: "attention-pose",
      paths: [paths[subject] ?? subject],
      category: "warning",
      confidence: "confirmed",
      blocks: false,
      hold: true,
      message:
        "Performer holds a rigid upright attention pose with straight arms at the sides. Give them an athletic stance, weight shift, or active gesture.",
      witness: {
        ...(clipped ? {} : { time: { filmTime: end }, point }),
        interval: { start, end },
        rank: duration,
        measurements: [{ name: "duration", value: duration, limit, unit: "s" }],
      },
    };
    coverage.push({ check: finding.check, key, paths: finding.paths, required: false, success: true });
    const { point: _point, ...witness } = finding.witness;
    const endFrame: number = frameAt(end);
    return {
      finding, summary: { ...finding, witness },
      firstFrame: frameAt(start), endFrame, witnessFrame: endFrame,
    };
  });
  return (filmTime, window, exact = false) => {
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
    appendProjectedIntervals(findings, intervals, filmTime, frameAt(filmTime), window, exact);
    return { findings, coverage };
  };
}
