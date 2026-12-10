import type { IAutoMovieActingRhythmError, IAutoMovieInspectionDiagnostics, IAutoMovieMotionError } from "@automovie/interface";

import { countEncodedFrames } from "../encoded-timing/countEncodedFrames";

/** Prepare film-time findings once and expose the ones active at a sample. */
export function projectMotionDiagnostics(
  diagnostics: readonly (IAutoMovieMotionError | IAutoMovieActingRhythmError)[] | undefined,
  fps: number,
  duration: number,
): (filmTime: number, window?: IAutoMovieInspectionDiagnostics.IInterval) => Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  const lastFrame: number = countEncodedFrames(fps, duration) - 1;
  // The last encoded frame covers the end of the film, which has no sample of its own.
  function frameAt(second: number): number {
    return Math.min(lastFrame, Math.round(second * fps));
  }
  const instants: Map<number, IAutoMovieInspectionDiagnostics.IFinding[]> = new Map();
  const untimed: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const intervals: [IAutoMovieInspectionDiagnostics.IFinding, number, number, number | undefined][] = [];
  const coverage: Map<string, IAutoMovieInspectionDiagnostics.ICoverage> = new Map();
  for (const [index, finding] of (diagnostics ?? []).entries()) {
    const location: (typeof finding)["location"] = finding.location;
    const second: number | undefined = location?.filmTime;
    const interval: IAutoMovieInspectionDiagnostics.IInterval | undefined = finding.domain === "rhythm"
      ? { start: finding.span[0], end: finding.span[1] }
      : undefined;
    const projected: IAutoMovieInspectionDiagnostics.IFinding = {
      check: finding.domain === "motion" ? "motion-refusal" : "acting-rhythm",
      key: JSON.stringify([finding.path, index]),
      code: finding.kind,
      paths: location?.subject === undefined ? [] : [location.subject],
      category: finding.severity,
      confidence: "confirmed",
      message: `${finding.reason}. ${finding.fix}`,
      witness: {
        ...(second === undefined ? {} : { time: { filmTime: second } }),
        ...(location?.point === undefined ? {} : { point: location.point }),
        ...(interval === undefined ? {} : { interval }),
      },
    };
    coverage.set(projected.key, {
      check: projected.check,
      key: projected.key,
      paths: projected.paths,
      required: false,
      success: true,
    });
    const frame: number | undefined = second !== undefined && second >= 0 && second <= duration
      ? frameAt(second)
      : undefined;
    if (interval !== undefined) {
      if (interval.end >= 0 && interval.start <= duration)
        intervals.push([projected, frameAt(interval.start), frameAt(interval.end), frame]);
    } else if (second === undefined) untimed.push(projected);
    else if (frame !== undefined) {
      const existing: IAutoMovieInspectionDiagnostics.IFinding[] | undefined = instants.get(frame);
      if (existing === undefined) instants.set(frame, [projected]);
      else existing.push(projected);
    }
  }
  const timed: readonly IAutoMovieInspectionDiagnostics.IFinding[] = [...instants.values()].flat().sort(
    (a, b): number => a.witness.time!.filmTime - b.witness.time!.filmTime,
  );
  return (filmTime: number, window?: IAutoMovieInspectionDiagnostics.IInterval): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> => {
    const frame: number = frameAt(filmTime);
    const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [...untimed];
    if (window === undefined) findings.push(...(instants.get(frame) ?? []));
    else {
      let first: number = 0;
      let last: number = timed.length;
      while (first < last) {
        const middle: number = Math.floor((first + last) / 2);
        if (timed[middle]!.witness.time!.filmTime < window.start) first = middle + 1;
        else last = middle;
      }
      for (let i: number = first; i < timed.length && timed[i]!.witness.time!.filmTime < window.end; ++i)
        findings.push(timed[i]!);
    }
    for (const [finding, firstFrame, endFrame, witnessFrame] of intervals) {
      const span: IAutoMovieInspectionDiagnostics.IInterval = finding.witness.interval!;
      if (window === undefined ? frame < firstFrame || frame > endFrame : span.end < window.start || span.start >= window.end) continue;
      const second: number | undefined = finding.witness.time?.filmTime;
      if (finding.witness.point === undefined || second === undefined || (window === undefined ? witnessFrame === frame : second >= window.start && second < window.end))
        findings.push(finding);
      else {
        const { point: _point, ...witness }: IAutoMovieInspectionDiagnostics.IWitness = finding.witness;
        findings.push({ ...finding, witness });
      }
    }
    return {
      findings,
      coverage: findings.map((finding: IAutoMovieInspectionDiagnostics.IFinding) =>
        coverage.get(finding.key)!),
    };
  };
}
