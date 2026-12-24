import type {
  IAutoMovieConstraintViolation,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { ITupleMap } from "./ITupleMap";
import { createTupleMap } from "./createTupleMap";

/**
 * Append one confirmed finding per distinct violation of a rule, merging the
 * expectations of violations that share kind, path and severity, and ranking
 * each by the magnitude of the measure its path names.
 */
export function appendViolations(
  findings: IAutoMovieInspectionDiagnostics.IFinding[],
  check: string,
  key: string,
  paths: readonly string[],
  violations: readonly IAutoMovieConstraintViolation[],
  witness: IAutoMovieInspectionDiagnostics.IWitness,
): void {
  if (violations.length === 0) return;
  const unique: ITupleMap<IAutoMovieConstraintViolation> = createTupleMap();
  for (const violation of violations) {
    const identity: ITupleMap.Key = [
      violation.kind,
      violation.path,
      violation.severity,
    ];
    const prior: IAutoMovieConstraintViolation | undefined =
      unique.get(identity);
    unique.set(
      identity,
      prior === undefined || prior.expected === violation.expected
        ? violation
        : {
            ...violation,
            expected: `${prior.expected}. ${violation.expected}`,
          },
    );
  }
  for (const violation of unique.values()) {
    const measure: IAutoMovieInspectionDiagnostics.IMeasurement | undefined = witness.measurements?.find(
      ({ name }: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
        violation.path.endsWith(`.${name}`),
    );
    findings.push({
      check,
      key,
      code: `${check}-${violation.kind}-${violation.severity}`,
      paths: [...new Set([...paths, violation.path])],
      category: violation.severity,
      confidence: "confirmed",
      message: violation.expected,
      witness:
        measure === undefined || typeof measure.value !== "number"
          ? witness
          : { ...witness, rank: Math.abs(measure.value) },
    });
  }
}
