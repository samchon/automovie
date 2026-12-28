import type {
  IAutoMoviePolylineFit,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenRunDescription,
} from "../contracts";

/** Reports the saved curve names and fitting quality for an addressed run. */
export function describeRecoveryOpenRun(
  bundle: IAutoMovieRecoveryMeshSections,
  nodes: IAutoMovieRecoveryOpenRunDescription.INodes,
): IAutoMovieRecoveryOpenRunDescription.IResult {
  const curves: string[] = [];
  const diagnostics: string[] = [];
  let fitTargetMisses: number = 0;
  let unqualifiedFitMetadata: number = 0;
  let fitPolylineUpperEstimateMaximumMm: number | null = 0;
  let sourceSpans: number = 0;
  for (const node of nodes) {
    const observed: IAutoMoviePolylineFit =
      bundle.reports[node.section]!.open[node.arc]!;
    curves.push(observed.curve.name);
    sourceSpans += observed.curve.spans.length;
    if (observed.toleranceMet === false) fitTargetMisses++;
    const estimate: number = observed.polylineUpperEstimateMm;
    if (estimate < 0) {
      unqualifiedFitMetadata++;
      diagnostics.push(
        `Open path ${node.section}:${node.arc} fit qualification metadata is unavailable`,
      );
    }
    fitPolylineUpperEstimateMaximumMm =
      fitPolylineUpperEstimateMaximumMm !== null && estimate >= 0
        ? Math.max(fitPolylineUpperEstimateMaximumMm, estimate)
        : null;
  }
  return {
    curves,
    diagnostics,
    fitTargetMisses,
    unqualifiedFitMetadata,
    fitPolylineUpperEstimateMaximumMm,
    sourceSpans,
  };
}
