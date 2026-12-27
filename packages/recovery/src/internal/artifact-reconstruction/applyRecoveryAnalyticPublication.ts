import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryAnalyticPublication,
  IAutoMovieRecoveryInputHashes,
  IAutoMovieRecoveryTensorFamiliesInput,
} from "../contracts";

import { checkRecoveryCurveOverride } from "./checkRecoveryCurveOverride";

/**
 * Bind an analytic coefficient extension to its original saved curve and
 * continuation artifacts. A published curve that cannot stand for its original
 * is left out with a diagnostic, and the original stays.
 */
export function applyRecoveryAnalyticPublication(
  bundle: IAutoMovieRecoveryTensorFamiliesInput,
  publication: IAutoMovieRecoveryAnalyticPublication,
  hashes: IAutoMovieRecoveryInputHashes,
): IAutoMovieRecoveryTensorFamiliesInput {
  if (
    !/^[0-9a-f]{40,64}$/i.test(publication.sourceCommit) ||
    publication.curveBundleSha256 !== hashes.curveBundleSha256 ||
    publication.continuationSha256 !== hashes.continuationSha256 ||
    bundle.analyticDomains?.length ||
    bundle.coefficientPublication
  )
    throw new Error(
      "An unused analytic publication must bind both exact original inputs",
    );
  const originals: Map<string, IAutoMovieCubicBezierCurve64> = new Map(),
    ambiguous: Set<string> = new Set();
  for (const section of bundle.loft.sections)
    for (const loop of section.loops) {
      if (originals.has(loop.curve.name)) ambiguous.add(loop.curve.name);
      originals.set(loop.curve.name, loop.curve);
    }
  for (const row of bundle.reports)
    for (const arc of row.open) {
      if (originals.has(arc.curve.name)) ambiguous.add(arc.curve.name);
      originals.set(arc.curve.name, arc.curve);
    }
  const curves: Map<string, IAutoMovieCubicBezierCurve64> = new Map();
  const accepted: { curveName: string; dataUpperEstimateMm: number }[] = [];
  const omitted: string[] = [];
  for (const row of publication.curveOverrides) {
    const name: string = row.curve.name;
    const reason: string | null = checkRecoveryCurveOverride(
      row,
      ambiguous.has(name) || curves.has(name) ? undefined : originals.get(name),
    );
    if (reason !== null) {
      omitted.push(`Published curve "${name}" left out: ${reason}`);
      continue;
    }
    curves.set(name, row.curve);
    accepted.push({
      curveName: name,
      dataUpperEstimateMm: row.dataUpperEstimateMm,
    });
  }
  return {
    ...bundle,
    loft: {
      ...bundle.loft,
      sections: bundle.loft.sections.map(
        (
          section: IAutoMovieRecoveryTensorFamiliesInput["loft"]["sections"][number],
        ): IAutoMovieRecoveryTensorFamiliesInput["loft"]["sections"][number] => ({
          ...section,
          loops: section.loops.map(
            (
              loop: (typeof section.loops)[number],
            ): (typeof section.loops)[number] => ({
              ...loop,
              curve: curves.get(loop.curve.name) ?? loop.curve,
            }),
          ),
        }),
      ),
    },
    reports: bundle.reports.map(
      (
        row: IAutoMovieRecoveryTensorFamiliesInput["reports"][number],
      ): IAutoMovieRecoveryTensorFamiliesInput["reports"][number] => ({
        ...row,
        open: row.open.map(
          (arc: (typeof row.open)[number]): (typeof row.open)[number] => ({
            ...arc,
            curve: curves.get(arc.curve.name) ?? arc.curve,
          }),
        ),
      }),
    ),
    analyticDomains: publication.analyticDomains,
    coefficientPublication: {
      sourceCommit: publication.sourceCommit,
      overrides: accepted,
    },
    diagnostics: [
      ...bundle.diagnostics,
      ...omitted,
      "Original observation-fit reports are retained. Replaced named coefficients have separate numerical PL-data estimates in coefficientPublication; no source-interior, material-phase or embedding qualification follows.",
    ],
  };
}
