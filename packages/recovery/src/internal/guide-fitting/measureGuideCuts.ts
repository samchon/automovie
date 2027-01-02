import type { AutoMovieRecoveryGuideFitting } from "../../guides";
import type { IAutoMovieRecoveryError } from "../contracts";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import type { IGuideRow } from "./IGuideRow";
import { measureGuideArc } from "./measureGuideArc";
import { polarRow } from "./polarRow";
import { readGuideSection } from "./readGuideSection";

/** Measure independent cuts against the reconstructed editable guide polygon. */
export function measureGuideCuts(
  model: AutoMovieRecoveryGuideFitting.IModel,
  rows: readonly IGuideRow[],
  toleranceMm: number,
  pathPrefix: string,
): {
  errorsMm: AutoMovieRecoveryGuideFitting.ICutError[];
  errorMm: number | null;
  findings: IAutoMovieRecoveryError[];
} {
  const errorsMm: AutoMovieRecoveryGuideFitting.ICutError[] = [];
  const findings: IAutoMovieRecoveryError[] = [];
  const sharedModelFaults: Set<string> = new Set();
  let maximum: number | null = null;
  const work = { boundaryChecks: 0 };
  for (const [i, row] of rows.entries()) {
    const read = readGuideSection(model, row.stationMm);
    if (!read.success) {
      for (const error of read.errors) {
        if (error.path === "$stationMm") {
          findings.push({ ...error, path: `${pathPrefix}[${i}].stationMm` });
          continue;
        }
        const key: string = `${error.path}|${error.kind}|${error.reason}`;
        if (sharedModelFaults.has(key)) continue;
        sharedModelFaults.add(key);
        findings.push(error);
      }
      continue;
    }
    const template: IGuideRow | null = polarRow({
      stationMm: row.stationMm,
      closed: true,
      pointsMm: read.value.pointsMm,
    });
    if (template === null) {
      findings.push(recoveryFinding(`${pathPrefix}[${i}].pointsMm`, "refused",
        "The reconstructed section is not a single closed star-shaped loop."));
      continue;
    }
    const arc = measureGuideArc([row], template.points, template.points[0]!, template.points[0]!, work);
    // An unrepresentable intersection is not a measurement at any tolerance.
    if (arc.miss === Infinity) {
      findings.push(recoveryFinding(`${pathPrefix}[${i}].pointsMm`, "refused",
        "The ray intersection is outside the representable range."));
      continue;
    }
    errorsMm.push({ stationMm: row.stationMm, errorMm: arc.miss });
    maximum = maximum === null ? arc.miss : Math.max(maximum, arc.miss);
    if (arc.miss > toleranceMm)
      findings.push(recoveryFinding(`${pathPrefix}[${i}]`, "refused",
        `Held-out reconstruction error ${arc.miss} mm exceeds the tolerance of ${toleranceMm} mm.`));
  }
  return { errorsMm, errorMm: maximum, findings };
}
