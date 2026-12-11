import { AutoMovieEngineCurve } from "@automovie/engine";
import type {
  IAutoMovieContourLoft64,
  IAutoMovieModel,
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorRealization,
} from "@automovie/interface";

import {
  realizeRecoveryAnalyticDomains,
} from "../atlas-compilation/realizeRecoveryAnalyticDomains";
import {
  realizeRecoveryTensorFamilies,
} from "../atlas-compilation/realizeRecoveryTensorFamilies";

/**
 * Generate saved ordinary tensor families and retained curve-only event or
 * contour domains. Delegated groups have one tensor owner and are not also tiled
 * by the contour operator. Shared analytic end-curve coefficients are admitted
 * before engine dispatch; their polygonal conformity and transverse continuity
 * remain independently unqualified. The contour engine shares each retained
 * generating boundary across incident slabs. Unmet fitting tolerances and
 * strip-quality failures remain visible and unqualified. An actual missing
 * incidence or unrepresentable primitive remains a local gap rather than a
 * quality warning. Optional work observation changes timing records only; saved
 * generating inputs are immutable.
 */
export function reconstructRecovery(
  bundle: IAutoMovieRecoveryTensorFamiliesInput,
  options: IAutoMovieReconstructRecovery.IOptions = {},
): IAutoMovieRecoveryReconstruction {
  if (
    bundle.reports.length !== bundle.loft.sections.length ||
    !bundle.loft.intervals
  )
    throw new Error(
      "A generic cubic bundle with explicit curve continuation is required",
    );
  const diagnostics: string[] = [...bundle.diagnostics];
  for (let i: number = 0; i < bundle.loft.sections.length; i++) {
    const report: IAutoMovieRecoveryMeshSections["reports"][number] =
      bundle.reports[i]!;
    const section: IAutoMovieContourLoft64.ISection = bundle.loft.sections[i]!;
    if (
      report.coordinateMm !== section.coordinateMm ||
      report.fits.length !== section.loops.length
    )
      throw new Error(
        "Recovery quality reports are not aligned with their curve authority",
      );
    for (const diagnostic of report.diagnostics)
      diagnostics.push(`${section.coordinateMm} mm: ${diagnostic}`);
  }
  const tensor: IAutoMovieRecoveryTensorRealization =
    realizeRecoveryTensorFamilies(bundle);
  const analytic: IAutoMovieRecoveryAnalyticRealization =
    options.analytic ?? realizeRecoveryAnalyticDomains(bundle);
  const replacements: Map<string, string> = new Map(tensor.replacements);
  for (const [key, id] of analytic.closedGroups) replacements.set(key, id);
  const delegated: Set<string> = new Set();
  const declaredGaps: Set<string> = new Set();
  const contour: ReturnType<typeof AutoMovieEngineCurve.realizeContourLoft64> =
    AutoMovieEngineCurve.realizeContourLoft64({
      ...bundle.loft,
      intervals: bundle.loft.intervals.map(
        (
          interval: IAutoMovieContourLoft64.IInterval,
          i: number,
        ): IAutoMovieContourLoft64.IInterval => ({
          ...interval,
          groups: interval.groups.map(
            (
              group: IAutoMovieContourLoft64.IInterval["groups"][number],
              j: number,
            ): IAutoMovieContourLoft64.IInterval["groups"][number] => {
              const owner: string | undefined = replacements.get(`${i}:${j}`);
              const reason: string | null =
                owner === undefined ? group.reason : `Saved domain delegated to analytic owner ${owner}`;
              const address: string = relationKey({
                beforeMm: interval.beforeMm,
                afterMm: interval.afterMm,
                incoming: group.before.length,
                outgoing: group.after.length,
                ...(reason === null ? {} : { reason }),
              });
              if (owner !== undefined) {
                delegated.add(address);
                return { ...group, supported: false, reason };
              }
              if (!group.supported) declaredGaps.add(address);
              return group;
            },
          ),
        }),
      ),
      observeWork: options.observeWork ?? false,
    });
  const generated: IAutoMovieContourLoft64.IResult | null = contour.value;
  const model: IAutoMovieModel = {
    id: "recovered-curves",
    name: null,
    origin: "generated",
    parts: [],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
  };
  model.parts.push(...tensor.parts, ...analytic.parts);
  const construction: IAutoMovieRecoveryTensorRealization["construction"] = [
    ...(generated?.construction ?? []),
    ...tensor.construction,
    ...analytic.construction,
  ];
  for (const report of [...tensor.reports, ...analytic.reports])
    diagnostics.push(
      ...report.diagnostics.map(
        (message: string): string => `${report.id}: ${message}`,
      ),
    );
  if (generated !== null && generated.mesh.indices!.length > 0)
    model.parts.push({
      id: "recovery.curve-loft",
      name: null,
      geometry: { type: "mesh", mesh: generated.mesh },
      material: null,
      attachedBone: null,
      transform: null,
    });
  const unresolved: IAutoMovieContourLoft64.IResult["unresolved"] =
    (generated?.unresolved ?? []).filter(
      (record): boolean => !delegated.has(relationKey(record)),
    );
  const contourFindings: IAutoMovieRecoveryError.IGeometry[] = [
    ...(contour.success ? [] : contour.errors),
    ...(contour.warnings ?? []),
  ].flatMap((source): IAutoMovieRecoveryError.IGeometry[] => {
    const relation = source.value;
    const address: string | null =
      source.path === "$input.intervals" &&
      typeof relation === "object" && relation !== null &&
      "beforeMm" in relation && "afterMm" in relation &&
      "incoming" in relation && "outgoing" in relation
        ? relationKey(relation as IAutoMovieContourLoft64.IUnresolvedRelationship)
        : null;
    if (address !== null && delegated.has(address)) return [];
    return [{
      ...source,
      domain: "recovery",
      kind: "geometry",
      source,
      severity: address !== null && declaredGaps.has(address) ? "warning" : source.severity,
    }];
  });
  return {
    model,
    construction,
    diagnostics,
    unresolved,
    ...(contourFindings.length === 0 ? {} : { contourFindings }),
    stripObservations: generated?.stripObservations ?? [],
    primitiveRanges: generated?.primitiveRanges ?? [],
    interactionObservations: generated?.interactionObservations ?? [],
    tensorReports: tensor.reports,
    analyticReports: analytic.reports,
  };
}

function relationKey(relation: IAutoMovieContourLoft64.IUnresolvedRelationship): string {
  return JSON.stringify([
    relation.beforeMm, relation.afterMm, relation.incoming, relation.outgoing, relation.reason ?? null,
  ]);
}
