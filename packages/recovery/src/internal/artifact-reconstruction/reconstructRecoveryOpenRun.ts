import { AutoMovieGeometryCurveGrid64 } from "@automovie/geometry";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveGrid64,
  IAutoMovieModelPart,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryLevel,
  IAutoMovieRecoveryLocalContinuationPreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenArcAddress,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenContinuationEdge,
  IAutoMovieRecoveryOpenCurveTip,
  IAutoMovieRecoveryOpenReconstruction,
  IAutoMovieRecoveryOpenRunDescription,
} from "../contracts";

import type { IRecoveryLevelWall } from "../level-sections/IRecoveryLevelWall";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import { describeRecoveryOpenRun } from "../section-connectivity/describeRecoveryOpenRun";
import {
  normalizeRecoveryOpenPath,
} from "../section-connectivity/normalizeRecoveryOpenPath";
import {
  prepareRecoveryLocalContinuation,
} from "../section-connectivity/prepareRecoveryLocalContinuation";
import { settleRecoveryOpenPhases } from "../section-connectivity/settleRecoveryOpenPhases";
import type { IRecoveryWallReconstruction } from "./IRecoveryWallReconstruction";
import { reconstructRecoveryWalls } from "./reconstructRecoveryWalls";

/**
 * Reconstructs source-free open surfaces in metres from saved cubics.
 *
 * One surface runs through each longest chain of arcs that continue one another,
 * and from or to the point where the first or last of them ends. At a height
 * with two sections it is joined with the other surfaces there and with the flat
 * pieces between them.
 */
export function reconstructRecoveryOpenRun(
  bundle: IAutoMovieRecoveryMeshSections,
  graph: IAutoMovieRecoveryOpenContinuation,
): IAutoMovieRecoveryOpenReconstruction.IResult {
  const {
    key,
    incoming,
    outgoing,
    starts,
    ends,
    pairs,
    unsupportedGroups,
  }: IAutoMovieRecoveryLocalContinuationPreparation.IResult =
    prepareRecoveryLocalContinuation(bundle, graph);
  const lines: IAutoMovieRecoveryOpenReconstruction.IResult["construction"] = [];
  const diagnostics: string[] = [];
  const parts: IAutoMovieModelPart[] = [];
  const walls: IRecoveryLevelWall[] = [];
  /** The part and the report of each wall. */
  const owners: { part: number; record: IAutoMovieRecoveryOpenReconstruction.IOpenRun }[] = [];
  // Both sections of one height are the same station of a surface that goes on.
  const heights: Map<number, number> = new Map(
    (bundle.levels ?? []).map(
      ({ afterMm, coordinateMm }: IAutoMovieRecoveryLevel): [number, number] => [
        afterMm,
        coordinateMm,
      ],
    ),
  );
  const changes: Set<number> = new Set(
    (bundle.levels ?? []).flatMap(
      ({ beforeMm, afterMm }: IAutoMovieRecoveryLevel): number[] => [
        beforeMm,
        afterMm,
      ],
    ),
  );
  function heightOf({ section }: IAutoMovieRecoveryOpenArcAddress): number {
    const coordinateMm: number = bundle.loft.sections[section]!.coordinateMm;
    return heights.get(coordinateMm) ?? coordinateMm;
  }
  const openReports: IAutoMovieRecoveryOpenReconstruction.IResult["openReports"] =
    { runs: [], pairs, unsupportedGroups, generatedRuns: 0 };
  const firsts: IAutoMovieRecoveryOpenArcAddress[] = bundle.reports.flatMap(
    ({ open }, section: number): IAutoMovieRecoveryOpenArcAddress[] =>
      open.flatMap(
        (_: unknown, arc: number): IAutoMovieRecoveryOpenArcAddress[] => {
          const address: IAutoMovieRecoveryOpenArcAddress = { section, arc };
          const at: string = key(address);
          return !incoming.has(at) && (outgoing.has(at) || starts.has(at) || ends.has(at))
            ? [address]
            : [];
        },
      ),
  );
  for (const start of firsts) {
    const nodes: IAutoMovieRecoveryOpenArcAddress[] = [start];
    const reversals: boolean[] = [
      graph.orientations[start.section]![start.arc] === -1,
    ];
    let current: IAutoMovieRecoveryOpenContinuationEdge | undefined = outgoing.get(
      key(start),
    );
    while (current) {
      const previousReversal: boolean = reversals.at(-1)!;
      nodes.push(current.after);
      reversals.push(previousReversal !== current.reverse);
      current = outgoing.get(key(current.after));
    }
    const id: string = `recovery.open.${key(start)}`;
    const metadata: IAutoMovieRecoveryOpenRunDescription.IResult =
      describeRecoveryOpenRun(bundle, nodes);
    diagnostics.push(
      ...metadata.diagnostics.map(
        (message: string): string => `${id}: ${message}`,
      ),
    );
    const record: (typeof openReports.runs)[number] = {
      id,
      firstSection: nodes[0]!.section,
      lastSection: nodes.at(-1)!.section,
      curves: metadata.curves,
      generated: false,
      reason: null,
      vertices: 0,
      triangles: 0,
      omittedZeroAreaTriangles: 0,
      unresolvedVertexNormals: 0,
      isolatedVertices: 0,
      overflowedNormalSums: 0,
    };
    try {
      const saved: IAutoMovieCubicBezierCurve64[] = [];
      const stations: number[] = [];
      for (const [i, n] of nodes.entries()) {
        const heightMm: number = heightOf(n);
        if (heightMm === stations.at(-1)) continue;
        stations.push(heightMm);
        saved.push(
          normalizeRecoveryOpenPath(
            bundle.reports[n.section]!.open[n.arc]!.curve,
            reversals[i]!,
          ),
        );
      }
      const from: IAutoMovieRecoveryOpenCurveTip | undefined = starts.get(
        key(start),
      ),
        to: IAutoMovieRecoveryOpenCurveTip | undefined = ends.get(
          key(nodes.at(-1)!),
        );
      const paths: IAutoMovieCubicBezierCurve64[] = settleRecoveryOpenPhases(
        saved,
      );
      if (from !== undefined) {
        stations.unshift(from.coordinateMm);
        paths.unshift(shrinkPath(paths[0]!, from.pointMm));
      }
      if (to !== undefined) {
        stations.push(to.coordinateMm);
        paths.push(shrinkPath(paths.at(-1)!, to.pointMm));
      }
      const guides: Set<number> = new Set([0, 1]);
      for (const path of paths) {
        let phase: number = 0;
        for (const width of path.phaseIntervals) {
          phase += width;
          guides.add(phase);
        }
      }
      const prepared: ReturnType<typeof AutoMovieGeometryCurveGrid64.tessellate> =
        AutoMovieGeometryCurveGrid64.tessellate({
          name: id,
          topologyDomain: id,
          stations,
          paths,
          resolutionMm: graph.resolutionMm,
          guides: [...guides].sort((a: number, b: number): number => a - b),
          maxVertices: graph.maxVerticesPerRun,
        });
      if (!prepared.success) {
        record.findings = [...prepared.errors, ...(prepared.warnings ?? [])];
        record.reason =
          prepared.errors.map(({ reason }): string => reason).join("\n");
        diagnostics.push(`${id}: open grid unresolved: ${record.reason}`);
        openReports.runs.push(record);
        continue;
      }
      if (prepared.warnings !== undefined) record.findings = prepared.warnings;
      const grid: IAutoMovieCurveGrid64.IResult = prepared.value;
      const grown: IRecoveryLevelWall["ends"] = [
        ...(from === undefined ? [{ node: 0, points: grid.boundaries.stationFirst.positions }] : []),
        ...(to === undefined ? [{ node: nodes.length - 1, points: grid.boundaries.stationLast.positions }] : []),
      ].flatMap(({ node, points }): IRecoveryLevelWall["ends"] =>
        changes.has(bundle.loft.sections[nodes[node]!.section]!.coordinateMm)
          ? [{ ...nodes[node]!, winding: reversals[node]! ? -1 : 1, points }]
          : [],
      );
      if (grown.length > 0) {
        walls.push({
          positions: grid.mesh.positions,
          indices: grid.mesh.indices!,
          ends: grown,
        });
        owners.push({ part: parts.length, record });
      }
      parts.push({
        id,
        name: null,
        geometry: { type: "mesh", mesh: grid.mesh },
        material: null,
        attachedBone: null,
        transform: null,
      });
      for (const line of grid.construction.lines) lines.push(line);
      record.generated = true;
      record.vertices = grid.counts.vertices;
      record.triangles = grid.counts.triangles;
      record.omittedZeroAreaTriangles = grid.counts.omittedZeroAreaTriangles;
      openReports.generatedRuns++;
      record.unresolvedVertexNormals = grid.counts.unresolvedVertexNormals;
      record.isolatedVertices = grid.counts.isolatedVertices;
      record.overflowedNormalSums = grid.counts.overflowedNormalSums;
      if (record.unresolvedVertexNormals)
        diagnostics.push(
          `${id}: ${record.unresolvedVertexNormals} vertex normals remain unqualified, including ${record.isolatedVertices} isolated vertices and ${record.overflowedNormalSums} overflowed normal sums; geometry remains displayed`,
        );
      for (let i: number = 0; i < nodes.length; i++) {
        const n: IAutoMovieRecoveryOpenArcAddress = nodes[i]!,
          sign: 1 | -1 | null = graph.orientations[n.section]![n.arc]!;
        if (sign === null || sign < 0 !== reversals[i])
          diagnostics.push(
            `${id}: source material orientation is unqualified at saved open arc ${key(n)}; geometry remains displayed`,
          );
      }
    } catch (failure: unknown) {
      record.reason =
        failure instanceof Error ? failure.message : String(failure);
      record.findings = [
        ...(record.findings ?? []),
        recoveryAdmissionFinding(
          `$input.bundle.reports[${start.section}].open[${start.arc}]`,
          metadata.curves,
          "Saved curves that one surface can run through.",
          record.reason,
          "Look at the saved curves of this run.",
        ),
      ];
      diagnostics.push(`${id}: open grid unresolved: ${record.reason}`);
    }
    openReports.runs.push(record);
  }
  const { reconstruction: base, walls: joined }: IRecoveryWallReconstruction = reconstructRecoveryWalls(
    bundle,
    {},
    walls,
  );
  for (const [i, mesh] of joined.entries()) {
    const { part, record }: (typeof owners)[number] = owners[i]!;
    parts[part]!.geometry = { type: "mesh", mesh };
    record.vertices = mesh.positions.length / 3;
    record.triangles = mesh.indices!.length / 3;
  }
  base.model.source.model.parts.push(...parts);
  return {
    ...base,
    construction: [...base.construction, ...lines],
    diagnostics: [
      ...base.diagnostics,
      ...graph.diagnostics,
      "Closed-only unresolved records are preserved independently; open continuation can supply additional surfaces for those previously unrepresented observations.",
      "Open surfaces use one normalized phase chart and station PCHIP per maximal run; neither source injectivity nor global path C1/G1 or surface error is certified.",
      ...diagnostics,
    ],
    openReports,
  };
}

/** A path of the same division as another whose every point is one point. */
function shrinkPath(
  path: IAutoMovieCubicBezierCurve64,
  point: AutoMovieVector3Tuple,
): IAutoMovieCubicBezierCurve64 {
  return {
    ...path,
    name: `${path.name}.end`,
    spans: path.spans.map(
      (): AutoMovieCubicBezierControls3 => [point, point, point, point],
    ),
  };
}
