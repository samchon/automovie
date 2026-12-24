import type {
  IAutoMovieCompilerFilm,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { prepareIntervalReader } from "./prepareIntervalReader";
import type { projectMotionDiagnostics } from "./projectMotionDiagnostics";

/** Present Film's editorial observations at their displayed frames and exact witnesses. */
export function projectAttentionSpans(
  spans: readonly (IAutoMovieCompilerFilm.IAttentionSpan & { readonly clipped?: boolean })[],
  paths: Readonly<Record<string, string>>,
  frameAt: (second: number) => number,
): ReturnType<typeof projectMotionDiagnostics> {
  const observed: readonly IAutoMovieInspectionDiagnostics.IFinding[] = spans.map((
    { subject, start, end, point, duration, limit, clipped },
    index,
  ): IAutoMovieInspectionDiagnostics.IFinding => ({
    check: "acting-rhythm",
    key: JSON.stringify([subject, "attention-pose", index]),
    code: "attention-pose",
    paths: [paths[subject] ?? subject],
    category: "warning",
    confidence: "confirmed",
    blocks: false,
    hold: true,
    message:
      "This performer stays still for the whole span. If that is not intended, give them a movement; if it is, declare the hold.",
    witness: {
      ...(clipped ? {} : { time: { filmTime: end }, point }),
      interval: { start, end },
      rank: duration,
      measurements: [{ name: "duration", value: duration, limit, unit: "s" }],
    },
  }));
  const coverage: readonly IAutoMovieInspectionDiagnostics.ICoverage[] = observed.map((
    { check, key, paths },
  ) =>
    ({ check, key, paths, required: false, success: true }));
  const read: ReturnType<typeof prepareIntervalReader> = prepareIntervalReader(
    observed,
    frameAt,
  );
  return (filmTime, window, exact) => ({
    findings: read(filmTime, window, exact),
    coverage,
  });
}
