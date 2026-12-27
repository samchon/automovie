import { AutoMovieGeometryCurve } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import type {
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryAnalyticRealization,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryLevelJoin,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryReconstruction,
  IAutoMovieRecoveryTensorFamiliesInput,
  IAutoMovieRecoveryTensorRealization,
} from "../contracts";

import {
  realizeRecoveryAnalyticDomains,
} from "../atlas-compilation/realizeRecoveryAnalyticDomains";
import {
  realizeRecoveryTensorFamilies,
} from "../atlas-compilation/realizeRecoveryTensorFamilies";
import type { IRecoveryLevelJoin } from "../level-sections/IRecoveryLevelJoin";
import type { IRecoveryLevelWall } from "../level-sections/IRecoveryLevelWall";
import { joinRecoveryLevels } from "../level-sections/joinRecoveryLevels";
import { createRecoveryPlaneFrame } from "../mesh-measurement/createRecoveryPlaneFrame";
import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";
import type { IRecoveryWallReconstruction } from "./IRecoveryWallReconstruction";
import { recoveredModel } from "./recoveredModel";
import { sliceRecoveryMesh } from "./sliceRecoveryMesh";

/**
 * Build the saved closed domains, and join them with given walls through open
 * curves at every height with two sections.
 *
 * The flat pieces between the walls belong to the closed part of the model. A
 * missing or misplaced quality report becomes a diagnostic of its height. It
 * leaves the closed geometry as it is, but holds no open curve for a joint.
 *
 * @param bundle The saved coefficients.
 * @param options As for the reconstruction without walls.
 * @param walls The surfaces through open curves that end at such a height.
 */
export function reconstructRecoveryWalls(
  bundle: IAutoMovieRecoveryTensorFamiliesInput,
  options: IAutoMovieReconstructRecovery.IOptions,
  walls: readonly IRecoveryLevelWall[],
): IRecoveryWallReconstruction {
  if (!bundle.loft.intervals)
    throw new Error(
      "A generic cubic bundle with explicit curve continuation is required",
    );
  const diagnostics: string[] = [...bundle.diagnostics];
  /** The saved open curves of each section. */
  const arcs: IAutoMovieCubicBezierCurve64[][] = [];
  for (let i: number = 0; i < bundle.loft.sections.length; i++) {
    const report: IAutoMovieRecoveryMeshSections["reports"][number] | undefined =
      bundle.reports[i];
    const section: IAutoMovieContourLoft64.ISection = bundle.loft.sections[i]!;
    if (
      report?.coordinateMm !== section.coordinateMm ||
      report.fits.length !== section.loops.length
    ) {
      diagnostics.push(
        `${section.coordinateMm} mm: the quality report at this place does not belong to this section`,
      );
      arcs.push([]);
      continue;
    }
    arcs.push(
      report.open.map(({ curve }): IAutoMovieCubicBezierCurve64 => curve),
    );
    for (const diagnostic of report.diagnostics)
      diagnostics.push(`${section.coordinateMm} mm: ${diagnostic}`);
  }
  for (const report of bundle.reports.slice(bundle.loft.sections.length))
    diagnostics.push(
      `${report.coordinateMm} mm: the quality report belongs to no section`,
    );
  const tensor: IAutoMovieRecoveryTensorRealization =
    realizeRecoveryTensorFamilies(bundle);
  const analytic: IAutoMovieRecoveryAnalyticRealization =
    options.analytic ?? realizeRecoveryAnalyticDomains(bundle);
  const replacements: Map<string, string> = new Map(tensor.replacements);
  for (const [key, id] of analytic.closedGroups) replacements.set(key, id);
  const delegated: Map<string, string> = new Map();
  const declaredGaps: Map<string, string> = new Map();
  const levels: readonly IAutoMovieRecoveryLevel[] = bundle.levels ?? [];
  const joined: ReadonlySet<number> = new Set(
    levels.map(({ beforeMm }: IAutoMovieRecoveryLevel): number => beforeMm),
  );
  const contour: ReturnType<typeof AutoMovieGeometryCurve.realizeContourLoft64> =
    AutoMovieGeometryCurve.realizeContourLoft64({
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
              if (owner !== undefined) {
                const reason: string = `Saved domain delegated to analytic owner ${owner}`;
                delegated.set(`${i}:${j}`, reason);
                return { ...group, supported: false, reason };
              }
              if (!group.supported && group.reason !== null)
                declaredGaps.set(`${i}:${j}`, group.reason);
              else if (joined.has(interval.beforeMm)) {
                const reason: string = "Joined in the plane of its height";
                delegated.set(`${i}:${j}`, reason);
                return { ...group, supported: false, reason };
              }
              return group;
            },
          ),
        }),
      ),
    });
  const lofted: IAutoMovieContourLoft64.IResult | null = contour.value;
  const joins: IAutoMovieRecoveryLevelJoin[] = [];
  const joinedWalls: IAutoMovieMesh[] = [];
  const open: boolean = levels.some(
    ({ pieces }: IAutoMovieRecoveryLevel): boolean => pieces !== undefined,
  );
  // An open mesh can have joints without a single closed curve.
  const generated: IAutoMovieContourLoft64.IResult | null =
    levels.length === 0 || (lofted === null && !open)
      ? lofted
      : joinLevels(lofted ?? {
          mesh: { positions: [], indices: [], normals: [], uvs: null, skin: null },
          construction: [],
          unresolved: [],
        });
  const parts: IAutoMovieModelPart[] = [...tensor.parts, ...analytic.parts];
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
  function joinLevels(
    source: IAutoMovieContourLoft64.IResult,
  ): IAutoMovieContourLoft64.IResult {
    const frame: ReturnType<typeof createRecoveryPlaneFrame> = createRecoveryPlaneFrame(
      [0, 0, 0],
      bundle.policy.axis,
      bundle.policy.reference,
      "$input.policy.axis",
    );
    if (!frame.success) throw new Error(frame.errors[0]!.reason);
    const result: IRecoveryLevelJoin = joinRecoveryLevels({
      loft: bundle.loft,
      levels,
      positions: source.mesh.positions,
      indices: source.mesh.indices!,
      ranges: source.primitiveRanges ?? [],
      borders: source.construction.map(
        ({ points }): AutoMovieVector3Tuple[] => points,
      ),
      walls,
      open: arcs,
      frame: frame.value,
      chordTolerance: bundle.loft.chordToleranceMm * METRES_PER_MILLIMETRE,
      scale: METRES_PER_MILLIMETRE,
    });
    joins.push(...result.joins);
    const triangle = (_: unknown, i: number): [number, number, number] =>
      [
        result.indices[3 * i]!,
        result.indices[3 * i + 1]!,
        result.indices[3 * i + 2]!,
      ];
    const point = (_: unknown, i: number): AutoMovieVector3Tuple =>
      [
        result.positions[3 * i]!,
        result.positions[3 * i + 1]!,
        result.positions[3 * i + 2]!,
      ];
    // The normals see both sides of every joint, also where parts are kept apart.
    const whole: { positions: number[]; indices: number[]; normals: number[] } = {
      positions: result.positions,
      indices: result.indices,
      normals: AutoMovieGeometryCurve.computeContourNormals64(
        Array.from({ length: result.positions.length / 3 }, point),
        Array.from({ length: result.indices.length / 3 }, triangle),
      ),
    };
    for (const { firstTriangle, triangleCount } of result.walls)
      joinedWalls.push(sliceRecoveryMesh(whole, firstTriangle, triangleCount));
    return {
      ...source,
      mesh: {
        ...source.mesh,
        ...sliceRecoveryMesh(whole, 0, result.walls[0]?.firstTriangle ?? result.indices.length / 3),
      },
      primitiveRanges: (source.primitiveRanges ?? []).map((range, i: number) => ({ ...range, ...result.ranges[i]! })),
      unresolved: [
        ...source.unresolved,
        ...result.joins.flatMap((
          { interval, group, reason }: IAutoMovieRecoveryLevelJoin,
        ): IAutoMovieContourLoft64.IUnresolvedRelationship[] =>
          reason === null
            ? []
            : [{
                interval,
                group,
                beforeMm: bundle.loft.intervals[interval]!.beforeMm,
                afterMm: bundle.loft.intervals[interval]!.afterMm,
                incoming: bundle.loft.intervals[interval]!.groups[group]!.before.length,
                outgoing: bundle.loft.intervals[interval]!.groups[group]!.after.length,
                reason,
              }],
        ),
      ],
    };
  }
  if (generated !== null && generated.mesh.indices!.length > 0)
    parts.push({
      id: "recovery.curve-loft",
      name: null,
      geometry: { type: "mesh", mesh: generated.mesh },
      material: null,
      attachedBone: null,
      transform: null,
    });
  const unresolved: IAutoMovieContourLoft64.IResult["unresolved"] =
    (generated?.unresolved ?? []).filter((record): boolean => {
      const address: string | null = relationAddress(record);
      const reason: string | undefined = address === null
        ? undefined
        : delegated.get(address);
      return reason === undefined || record.reason !== reason;
    });
  const contourFindings: IAutoMovieRecoveryError.IGeometry[] = [
    ...(contour.success ? [] : contour.errors),
    ...(contour.warnings ?? []),
  ].flatMap((source): IAutoMovieRecoveryError.IGeometry[] => {
    const address: string | null = relationAddress(source.value);
    if (address !== null && delegated.get(address) === source.reason) return [];
    return [{
      ...source,
      domain: "recovery",
      kind: "geometry",
      source,
      severity: address !== null && declaredGaps.get(address) === source.reason ? "warning" : source.severity,
    }];
  });
  const reconstruction: IAutoMovieRecoveryReconstruction = {
    model: recoveredModel("recovered-curves", parts),
    construction,
    diagnostics,
    unresolved,
    ...(contourFindings.length === 0 ? {} : { contourFindings }),
    stripObservations: generated?.stripObservations ?? [],
    primitiveRanges: generated?.primitiveRanges ?? [],
    ...(joins.length === 0 ? {} : { levelJoins: joins }),
    interactionObservations: generated?.interactionObservations ?? [],
    tensorReports: tensor.reports,
    analyticReports: analytic.reports,
  };
  return { reconstruction, walls: joinedWalls };
}

function relationAddress(relation: unknown): string | null {
  if (typeof relation !== "object" || relation === null ||
      !("interval" in relation) || typeof relation.interval !== "number" ||
      !("group" in relation) || typeof relation.group !== "number")
    return null;
  return `${relation.interval}:${relation.group}`;
}
