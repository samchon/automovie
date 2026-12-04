import {
  AutoMovieEngineBernsteinSubdivision64,
  AutoMovieEngineMath,
  AutoMovieEnginePlanarArea,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieBinary64Dyadic,
  IAutoMovieContourLoft64,
  IAutoMovieMeshCriticalVertex,
  IAutoMovieMeshPlaneContour,
  IAutoMoviePlaneFrame,
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryChartBoundaryChordsRefinement,
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryContourFaceSupportCollection,
  IAutoMovieRecoveryCriticalBracketsPreparation,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryDiskBoundaryPreparation,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryImageChartAssert,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
  IAutoMovieRecoveryOrderedContour,
  IAutoMovieRecoveryOrderedCuts,
  IAutoMovieRecoveryOrderedLineage,
  IAutoMovieRecoverySavedSectionCutsBinding,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoverySectionObservation,
  IAutoMovieRecoverySlabConnectivityGroup,
  IAutoMovieRecoverySlabGraph,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySlabs,
  IAutoMovieRecoverySourceLineage,
  IAutoMovieRecoverySourceSlabsObservation,
  IAutoMovieRecoverySourceTerminal,
  IAutoMovieRecoverySourceTerminalsObservation,
} from "@automovie/interface";

import { AutoMovieRecoveryBezierFit } from "../fitting/AutoMovieRecoveryBezierFit";
import { prepareCutExact } from "../internal/mesh-observations/prepareCutExact";
import { AutoMovieRecoveryObservation } from "../observation/AutoMovieRecoveryObservation";
import { AutoMovieRecoveryGeometry } from "./AutoMovieRecoveryGeometry";
import { AutoMovieRecoveryScalarIndex } from "./AutoMovieRecoveryScalarIndex";
import { AutoMovieRecoverySlabGraph } from "./AutoMovieRecoverySlabGraph";
import { prepareRecoveryChartIncidence } from "../internal/chart-topology/prepareRecoveryChartIncidence";
import type { IRecoveryChartIncidence } from "../internal/chart-topology/prepareRecoveryChartIncidence";
import type { IRecoveryChartFaceMeasurement } from "../internal/chart-topology/measureRecoveryChartFace";

/** Public operations for Auto Movie Recovery Shape. */
export namespace AutoMovieRecoveryShape {
  /**
   * Measures one connected surface with complete boundary cycles.
   *
   * Supply oriented triangles with safe integer addresses in the supplied
   * millimetre positions. The result contains their directed incidence,
   * physical edge lengths and summed area in square millimetres. Invalid
   * geometry, disconnected faces or ambiguous links call the supplied failure
   * handler.
   */
  export function analyzeMultiBoundarySurface(
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
    fail: (reason: string) => never,
    edgeKey: (a: number, b: number) => string,
  ): IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult {
    const adjacency: Map<number, number>[] = Array.from(
      vertices,
      (): Map<number, number> => new Map(),
    );
    const incident: number[][] = Array.from(vertices, (): number[] => []),
      faceAdjacent: number[][] = Array.from(triangles, (): number[] => []);
    let areaMm2: number = 0;
    const { edges, links }: IRecoveryChartIncidence =
      prepareRecoveryChartIncidence({
        vertices,
        triangles,
        edgeKey,
        fail,
        invalidArea: "a triangle area is collapsed",
        duplicate: "duplicate triangles are unsupported",
        onFace: (
          face: number,
          triangle: readonly [number, number, number],
          measured: IRecoveryChartFaceMeasurement,
        ): void => {
          areaMm2 += measured.areaMm2;
          for (const vertex of triangle) incident[vertex]!.push(face);
        },
      });
    if (incident.some((rows: number[]): boolean => !rows.length))
      fail("unused vertices do not belong to the surface");
    const successor: Map<number, number> = new Map(),
      predecessor: Set<number> = new Set();
    for (const rows of edges.values()) {
      const row: IAutoMovieRecoveryDirectedEdgeIncidence = rows[0]!;
      const p: Readonly<AutoMovieVector3Tuple> = vertices[row.a]!,
        q: Readonly<AutoMovieVector3Tuple> = vertices[row.b]!,
        length: number = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      if (length <= 0) fail("an edge length is collapsed");
      adjacency[row.a]!.set(row.b, length);
      adjacency[row.b]!.set(row.a, length);
      if (rows.length === 1) {
        if (successor.has(row.a) || predecessor.has(row.b))
          fail("a boundary vertex has multiple incident boundary arcs");
        successor.set(row.a, row.b);
        predecessor.add(row.b);
      } else if (
        rows.length !== 2 ||
        rows[0]!.a !== rows[1]!.b ||
        rows[0]!.b !== rows[1]!.a
      )
        fail("edge incidence is nonmanifold or winding is incoherent");
      else {
        faceAdjacent[rows[0]!.face]!.push(rows[1]!.face);
        faceAdjacent[rows[1]!.face]!.push(rows[0]!.face);
      }
    }
    const reached: Set<number> = new Set([0]),
      queue: number[] = [0];
    for (let i: number = 0; i < queue.length; i++)
      for (const next of faceAdjacent[queue[i]!]!)
        if (!reached.has(next)) {
          reached.add(next);
          queue.push(next);
        }
    if (reached.size !== triangles.length)
      fail("faces are not one edge-connected surface");
    for (let id: number = 0; id < vertices.length; id++) {
      const link: Map<number, Set<number>> = links[id]!,
        first: number = link.keys().next().value!,
        visited: Set<number> = new Set([first]),
        walk: number[] = [first];
      for (let i: number = 0; i < walk.length; i++)
        for (const next of link.get(walk[i]!)!)
          if (!visited.has(next)) {
            visited.add(next);
            walk.push(next);
          }
      const ends: number = [...link.values()].filter(
        (neighbors: Set<number>): boolean => neighbors.size === 1,
      ).length;
      if (
        visited.size !== link.size ||
        [...link.values()].some(
          (neighbors: Set<number>): boolean =>
            neighbors.size < 1 || neighbors.size > 2,
        ) ||
        (successor.has(id)
          ? ends !== 2 || !predecessor.has(id)
          : ends !== 0 || predecessor.has(id))
      )
        fail("a vertex link is not one boundary path or interior circle");
    }
    const cycles: number[][] = [],
      visited: Set<number> = new Set();
    for (const first of successor.keys()) {
      if (visited.has(first)) continue;
      const cycle: number[] = [];
      let current: number = first;
      do {
        if (visited.has(current) || !successor.has(current))
          fail("boundary traversal is not a disjoint complete cycle");
        visited.add(current);
        cycle.push(current);
        current = successor.get(current)!;
      } while (current !== first);
      if (cycle.length < 3)
        fail("a boundary cycle needs at least three vertices");
      cycles.push(cycle);
    }
    return { edges, adjacency, incident, cycles, areaMm2 };
  }

  /**
   * Admit the metric pixel chart and verify measured row/cell coordinates.
   * Adjacent occupied rows must form one eight-connected foreground component.
   * The relative binary64 bound covers arithmetic roundoff, not segmentation or
   * camera uncertainty. A chart whose frame offset overwhelms pixel increments
   * refuses instead of publishing aliased stations as calibrated measurements.
   */
  export function assertImageChart(
    view: Pick<
      IAutoMovieRecoveryImageInput["views"][number],
      "width" | "height" | "camera"
    >,
  ): IAutoMovieRecoveryImageChartAssert.IResult {
    const pitch: number = view.camera.pixelPitchMm;
    const [u0, v0]: [number, number] = view.camera.principalPointPx;
    if (pitch <= 0)
      throw new Error("invalid-pixel-chart: positive pixel pitch required");
    const scale: number = Math.max(
      1,
      Math.abs(u0),
      Math.abs(v0),
      view.width,
      view.height,
    );
    if (pitch * 0.001 <= 0 || scale * 128 * Number.EPSILON >= 1)
      throw new Error(
        "ill-conditioned-pixel-chart: metric frame cannot preserve pixel increments",
      );
    const limits: number[] = [
      -u0 * pitch,
      (view.width - u0) * pitch,
      (v0 - view.height) * pitch,
      v0 * pitch,
    ];
    if (limits[0] >= limits[1] || limits[2] >= limits[3])
      throw new Error(
        "invalid-pixel-chart: image edges need distinct metric coordinates",
      );
    const epsilon: number = 64 * Number.EPSILON * scale;
    return {
      assertRow: (
        row: IAssertRecoveryImageChartAssertRow,
        previous?: IAssertRecoveryImageChartAssertRowPrevious,
      ): void => {
        const r: number = v0 - row.yMm / pitch - 0.5,
          left: number = u0 + row.lowerMm / pitch,
          right: number = u0 + row.upperMm / pitch;
        if (
          ![r, left, right].every(
            (value: number): boolean =>
              Math.abs(value - Math.round(value)) <= epsilon,
          ) ||
          Math.round(r) < 1 ||
          Math.round(r) > view.height - 2 ||
          Math.round(left) < 1 ||
          Math.round(right) > view.width - 1 ||
          Math.round(left) >= Math.round(right) ||
          (previous !== undefined &&
            (Math.abs(Math.abs((row.yMm - previous.yMm) / pitch) - 1) > epsilon ||
              Math.round(left) > Math.round(u0 + previous.upperMm / pitch) ||
              Math.round(right) < Math.round(u0 + previous.lowerMm / pitch)))
        )
          throw new Error(
            "invalid-pixel-support: occupied rows and cell limits must form one eight-connected component in the supplied pixel chart",
          );
      },
    };
  }

  /**
   * Bind one fresh physical section cut to the complete saved raw contour
   * population. Match original contour ordinals, closure and source face
   * addresses. Saved curve names and publication indices remain
   * caller-attested. A mismatch returns `refused`; an admitted result returns
   * `bound` with current exact support.
   */
  export function bindSavedSectionCuts(
    input: IAutoMovieRecoverySavedSectionCutsBinding.IInput,
  ): IAutoMovieRecoverySavedSectionCutsBinding.IResult {
    function refuse(reason: string): IBindRecoverySavedSectionCutsRefuseResult {
      return {
        success: false,
        diagnostic: `Saved section ${input.saved.coordinateMm}: ${reason}`,
      };
    }
    if (input.saved.sourceLineage.length !== input.contours.length)
      return refuse("saved and raw contour counts differ");
    const records: Map<number, IAutoMovieRecoverySourceLineage> = new Map();
    const closed: Set<number> = new Set();
    const open: Set<number> = new Set();
    for (const record of input.saved.sourceLineage) {
      if (
        !record ||
        record.coordinateMm !== input.saved.coordinateMm ||
        record.contourIndex < 0 ||
        record.contourIndex >= input.contours.length ||
        records.has(record.contourIndex)
      )
        return refuse("invalid, repeated or foreign raw contour ordinal");
      if (
        !validFaces(
          record.sourceTriangleIds,
          input.prepared.mesh.triangles.length,
        ) ||
        (record.exactSourceTriangleIds !== undefined &&
          !validFaces(
            record.exactSourceTriangleIds,
            input.prepared.mesh.triangles.length,
          ))
      )
        return refuse("invalid original face-address population");
      const publication: IAutoMovieRecoverySourceLineage["publication"] =
        record.publication;
      if (
        !publication ||
        !["closed", "open", "failed", "degenerate"].includes(
          publication.success ? publication.type : publication.type,
        )
      )
        return refuse("unsupported saved publication kind");
      if (publication.success) {
        const ordinal: number =
          publication.type === "closed"
            ? publication.loopIndex
            : publication.reportIndex;
        const population: Set<number> =
          publication.type === "closed" ? closed : open;
        if (
          ordinal < 0 ||
          population.has(ordinal) ||
          !publication.curveName.trim()
        )
          return refuse("invalid or repeated caller curve reference");
        population.add(ordinal);
      } else if (publication.type === "failed" && !publication.diagnostic.trim())
        return refuse("failed publication has no saved diagnostic");
      records.set(record.contourIndex, record);
    }
    if (
      [closed, open].some((population: Set<number>): boolean =>
        [...population].some(
          (ordinal: number): boolean => ordinal >= population.size,
        ),
      )
    )
      return refuse(
        "saved curve ordinals are not a complete publication population",
      );
    const value: IAutoMovieRecoverySlabs["sections"][number] = {
      coordinateMm: input.saved.coordinateMm,
      observationIdentity: input.saved.observationIdentity,
      sourceLineage: [],
      rawContours: [],
    };
    for (const [contourIndex, contour] of input.contours.entries()) {
      input.checkpoint();
      const saved: IAutoMovieRecoverySourceLineage = records.get(contourIndex)!;
      const support: Set<number> = AutoMovieRecoveryShape.collectContourFaceSupport(
        contour.pts,
        input.prepared.vertexFaces,
        input.prepared.faceEdges,
        input.prepared.edgeKey,
      );
      if (!sameSet(saved.sourceTriangleIds, support))
        return refuse(
          `broad source incidence differs at contour ${contourIndex}`,
        );
      if (!contour.exactSourceTriangleIds)
        throw new Error("Slab-only cutting omitted exact source provenance");
      const exact: Set<number> = new Set(contour.exactSourceTriangleIds);
      if (
        saved.exactSourceTriangleIds !== undefined &&
        !sameSet(saved.exactSourceTriangleIds, exact)
      )
        return refuse(
          `exact source incidence differs at contour ${contourIndex}`,
        );
      const publication: IAutoMovieRecoverySourceLineage["publication"] =
        saved.publication;
      const degenerate: boolean = contour.pts.length < (contour.closed ? 3 : 2);
      if (
        (publication.success &&
          publication.type === "closed" &&
          (!contour.closed || degenerate)) ||
        (publication.success &&
          publication.type === "open" &&
          (contour.closed || degenerate)) ||
        (!publication.success && publication.type === "degenerate" && !degenerate)
      )
        return refuse(
          `saved closure/contact classification differs at contour ${contourIndex}`,
        );
      value.sourceLineage.push({
        coordinateMm: input.saved.coordinateMm,
        contourIndex,
        sourceTriangleIds: [...support],
        exactSourceTriangleIds: [...contour.exactSourceTriangleIds],
        publication: { ...publication },
      });
      value.rawContours.push({
        contourIndex,
        closed: contour.closed,
        observationCount: contour.pts.length,
        savedClosureCompared:
          publication.success || publication.type !== "failed",
      });
    }
    return { success: true, value };
  }

  /**
   * Collect broad original-face support for a sampled cut contour. Union
   * incident faces at sampled source vertices and crossed edges. The result can
   * include a face that touched only an endpoint.
   */
  export function collectContourFaceSupport(
    points: IAutoMovieRecoveryContourFaceSupportCollection.IPoints,
    vertexFaces: ReadonlyMap<number, ReadonlySet<number>>,
    faceEdges: ReadonlyMap<string, ReadonlySet<number>>,
    edgeKey: (a: number, b: number) => string,
  ): Set<number> {
    const support: Set<number> = new Set();
    for (const point of points) {
      const incident: ReadonlySet<number> | undefined =
        point.a === point.b
          ? vertexFaces.get(point.a)
          : faceEdges.get(edgeKey(point.a, point.b));
      if (incident) for (const triangle of incident) support.add(triangle);
    }
    return support;
  }

  /**
   * Extract cubic contour observations from a registered source mesh in
   * millimetres at automatic stations and critical brackets. An optional
   * section limit keeps a sorted prefix and reports the omitted coverage. A
   * lineage callback receives copied source face addresses, including local
   * failures and isolated contacts. Progress or lineage failure propagates.
   */
  export function extractMeshSections(
    input: IAutoMovieRecoveryInput,
    progress?: (phase: string, completed: number, total: number) => void,
    sectionLimit?: number,
    onSourceLineage?: (observation: IAutoMovieRecoverySourceLineage) => void,
  ): IAutoMovieRecoveryMeshSections {
    if (sectionLimit !== undefined && sectionLimit < 2)
      throw new Error("A checkpoint needs at least two automatic stations");
    if (
      input.stepMm <= 0 ||
      input.cornerDegrees <= 0 ||
      input.cornerDegrees >= 180 ||
      input.maxSections < 2 ||
      (input.sourceOrientationSign !== 1 && input.sourceOrientationSign !== -1)
    )
      throw new Error("Invalid automatic section policy");
    const frame: IAutoMoviePlaneFrame = AutoMovieRecoveryGeometry.planeFrame(
      [0, 0, 0],
      input.axis,
      input.reference,
    );
    const vertices: typeof input.verticesMm = input.verticesMm;
    if (
      !vertices.length ||
      vertices.some(
        (p: Readonly<AutoMovieVector3Tuple>): boolean => p.length !== 3,
      )
    )
      throw new Error("Physical mesh positions required");
    if (
      !input.triangles.length ||
      input.triangles.some(
        (t: number[]): boolean =>
          t.length !== 3 ||
          t.some((i: number): boolean => i < 0 || i >= vertices.length),
      )
    )
      throw new Error("Valid source triangle addresses required");
    const {
      aliases,
      canon,
      mesh,
      faceEdges,
      vertexFaces,
    }: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
      AutoMovieRecoveryShape.prepareMeshIncidence(input, vertices);
    function project(p: Readonly<AutoMovieVector3Tuple>): number {
      return p[0] * frame.n[0] + p[1] * frame.n[1] + p[2] * frame.n[2];
    }
    const scalarHeights: number[] = vertices.map(project);
    const scalarIndex: IAutoMovieRecoveryScalarIndex.ICreateResult = AutoMovieRecoveryScalarIndex.create(
      mesh.triangles,
      scalarHeights,
    );
    const slice: (
      plane: IAutoMoviePlaneFrame,
      level: number,
      candidates?: readonly number[],
      select?: (triangle: number) => boolean,
    ) => IAutoMovieMeshPlaneContour[] = prepareCutExact(mesh, scalarHeights);
    const observe: (
      input: Omit<
        IAutoMovieRecoverySlabGraph.IObserveInput,
        "triangles" | "canon" | "heights"
      >,
    ) => IAutoMovieRecoverySlabConnectivityGroup[] = AutoMovieRecoverySlabGraph.prepare(
      {
        triangles: mesh.triangles,
        canon,
        heights: scalarHeights,
      },
    );
    const heights: number[] = [...new Set(scalarHeights)].sort(
      (a: number, b: number): number => a - b,
    );
    const low: number = heights[0]!,
      high: number = heights[heights.length - 1]!;
    if (high <= low)
      throw new Error("Mesh sweep has no representable physical extent");
    if (Math.ceil((high - low) / input.stepMm) > input.maxSections)
      throw new Error("Nominal station budget exhausted");
    const levels: Set<number> = new Set();
    const offset: number = Math.min(input.stepMm / 4, (high - low) / 1000);
    levels.add(low - offset);
    levels.add(high + offset);
    for (let k: number = 0; low + (k + 0.5) * input.stepMm < high; k++) {
      levels.add(low + (k + 0.5) * input.stepMm);
      if (levels.size > input.maxSections)
        throw new Error("Automatic station budget exhausted");
    }
    const diagnostics: string[] = [
      "Cut convention: unmodified binary64 signed distances; exact-zero vertices and coplanar patch boundaries are retained. Signs and intersections are not certified predicates.",
      "Exact positional aliases can join touching components; they establish incidence only and displace no positions.",
      "Face orientation follows the registered material-side sign; mixed shells are not silently repaired.",
      "Within-section estimates do not bound between-section surfaces or certify source embedding.",
    ];
    const topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"] = [];
    const criticals: IAutoMovieMeshCriticalVertex[] = AutoMovieRecoveryGeometry.critical(
      mesh,
      frame.n,
      scalarHeights,
      input.criticalPolicy,
    );
    const {
      unsupportedVertices,
      bracketed,
    }: IAutoMovieRecoveryCriticalBracketsPreparation.IResult =
      AutoMovieRecoveryShape.prepareCriticalBrackets(
        criticals,
        heights,
        input.stepMm,
        levels,
        diagnostics,
        topologyGaps,
      );
    if (levels.size > input.maxSections)
      throw new Error("Critical section budget exhausted");
    const orientation: (
      plane: IAutoMoviePlaneFrame,
      polyline: IAutoMovieMeshPlaneContour,
    ) => number = AutoMovieRecoveryGeometry.sourceOrientation(
      mesh,
      input.sourceOrientationSign,
    );
    const cache: Map<number, IExtractRecoveryMeshSectionsCacheEntry> = new Map();
    let observations: number = 0,
      spans: number = 0;
    const plannedLevels: number[] = [...levels].sort(
      (a: number, b: number): number => a - b,
    );
    const retainedLevels: number[] =
      sectionLimit === undefined
        ? plannedLevels
        : plannedLevels.slice(0, sectionLimit);
    // Automatic extraction calls this observer without binding a receiver.
    const publishSourceLineage:
      | ((observation: IAutoMovieRecoverySourceLineage) => void)
      | undefined = onSourceLineage
        ? (observation: IAutoMovieRecoverySourceLineage): void =>
            onSourceLineage(observation)
        : undefined;
    progress?.("sections", 0, retainedLevels.length);
    for (const coordinateMm of retainedLevels) {
      const plane: IAutoMoviePlaneFrame = {
        ...frame,
        origin: [
          frame.n[0] * coordinateMm,
          frame.n[1] * coordinateMm,
          frame.n[2] * coordinateMm,
        ],
      };
      const contours: IAutoMovieMeshPlaneContour[] = slice(
        plane,
        coordinateMm,
        scalarIndex.cut(coordinateMm),
      );
      const observed = AutoMovieRecoveryShape.observeSection({
        coordinateMm,
        plane,
        contours,
        faceEdges,
        vertexFaces,
        orientation,
        policy: input,
        onSourceLineage: publishSourceLineage,
      });
      observations += observed.observations;
      spans += observed.spans;
      cache.set(coordinateMm, observed);
      if (cache.size % 64 === 0 || cache.size === retainedLevels.length)
        progress?.("sections", cache.size, retainedLevels.length);
    }
    const events: IAutoMovieContourLoft64.IEvent[] = bracketed.map(
      (
        { event, before, after }: (typeof bracketed)[number],
        i: number,
      ): IAutoMovieContourLoft64.IEvent => ({
        name: `critical.${i}`,
        coordinateMm: event.level,
        beforeMm: before,
        afterMm: after,
        before:
          cache
            .get(before)
            ?.supports.flatMap((s: Set<number>, k: number): number[] =>
              s.has(event.vertex) ? [k] : [],
            ) ?? [],
        after:
          cache
            .get(after)
            ?.supports.flatMap((s: Set<number>, k: number): number[] =>
              s.has(event.vertex) ? [k] : [],
            ) ?? [],
        kind:
          event.lower === 0
            ? "minimum"
            : event.upper === 0
              ? "maximum"
              : "saddle",
        regular:
          event.manifold &&
          !event.flat &&
          ((event.lower === 0 && event.upper === 1) ||
            (event.lower === 1 && event.upper === 0) ||
            (event.lower === 2 && event.upper === 2)),
        terminal: event.lower === 0 || event.upper === 0 ? event.p : null,
      }),
    );
    const declaredEvents: IAutoMovieContourLoft64.IEvent[] = [];
    const unconsumedEvents: IAutoMovieRecoveryMeshSections["unconsumedEvents"] =
      [];
    for (const event of events) {
      if (!cache.has(event.beforeMm) || !cache.has(event.afterMm))
        unconsumedEvents.push({
          event,
          reason:
            "Incomplete station-prefix checkpoint has not observed both event cuts",
        });
      else if (event.before.length + event.after.length > 0)
        declaredEvents.push(event);
      else
        unconsumedEvents.push({
          event,
          reason:
            "Source critical event has no displayable incident closed curve; its preimage remains unsupported",
        });
    }
    const entries: (typeof cache extends Map<number, infer T> ? T : never)[] = [
      ...cache.values(),
    ];
    const intervals: NonNullable<IAutoMovieContourLoft64["intervals"]>[number][] =
      [];
    progress?.("slabs", 0, entries.length - 1);
    for (let i: number = 1; i < entries.length; i++) {
      const before: (typeof entries)[number] = entries[i - 1]!,
        after: (typeof entries)[number] = entries[i]!;
      const defects: Set<number>[] = [...before.defects, ...after.defects];
      for (const event of criticals)
        if (
          unsupportedVertices.has(event.vertex) &&
          event.level >= before.section.coordinateMm &&
          event.level <= after.section.coordinateMm
        )
          defects.push(vertexFaces.get(event.vertex) ?? new Set());
      const groups: IAutoMovieRecoverySlabConnectivityGroup[] = observe({
        beforeMm: before.section.coordinateMm,
        afterMm: after.section.coordinateMm,
        before: before.faces,
        after: after.faces,
        defects,
        candidates: scalarIndex.slab(
          before.section.coordinateMm,
          after.section.coordinateMm,
        ),
      });
      intervals.push({
        beforeMm: before.section.coordinateMm,
        afterMm: after.section.coordinateMm,
        groups,
      });
      if (i % 64 === 0 || i === entries.length - 1)
        progress?.("slabs", i, entries.length - 1);
    }
    const policy: IAutoMovieRecoveryMeshSections["policy"] =
      AutoMovieRecoveryObservation.createObservationPolicy(input);
    const coverage: IAutoMovieRecoveryMeshSections["coverage"] =
      sectionLimit === undefined
        ? undefined
        : {
            complete: false,
            plannedSections: plannedLevels.length,
            retainedSections: retainedLevels.length,
            sourceRangeMm: [low, high],
            observedStationRangeMm: [
              retainedLevels[0]!,
              retainedLevels[retainedLevels.length - 1]!,
            ],
            unobservedStationRangeMm:
              retainedLevels.length < plannedLevels.length
                ? [
                    plannedLevels[retainedLevels.length]!,
                    plannedLevels[plannedLevels.length - 1]!,
                  ]
                : null,
            missingSourceRangeMm:
              retainedLevels[retainedLevels.length - 1]! < high
                ? [
                    Math.max(low, retainedLevels[retainedLevels.length - 1]!),
                    high,
                  ]
                : null,
          };
    if (coverage)
      diagnostics.push(
        "Incomplete computational station-prefix checkpoint: all unobserved source ranges remain missing; no terminal closure is authorized",
      );
    return {
      loft: {
        sections: entries.map(
          (s: (typeof entries)[number]): IAutoMovieContourLoft64.ISection =>
            s.section,
        ),
        events: declaredEvents,
        intervals,
        chordToleranceMm: input.chordToleranceMm,
      },
      reports: entries.map(
        (
          s: (typeof entries)[number],
        ): IAutoMovieRecoveryMeshSections["reports"][number] => s.report,
      ),
      diagnostics,
      topologyGaps,
      unconsumedEvents,
      policy,
      summary: {
        observations,
        spans,
        sections: cache.size,
        events: events.length,
        aliases: input.exactCoordinateAliases
          ? vertices.length - aliases.size
          : 0,
      },
      ...(coverage ? { coverage } : {}),
    };
  }

  /**
   * Reobserve named saved section planes in the original registered millimetre
   * frame. Supply byte-verified source and artifact identities, source
   * selection and original face mapping. The result records fresh raw cuts and
   * bound source lineage. Mismatched identity, frame, incidence or saved
   * populations throw.
   */
  export function observeOrderedCuts(
    input: IAutoMovieRecoveryOrderedLineage.IInput,
  ): IAutoMovieRecoveryOrderedCuts {
    const prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
      AutoMovieRecoveryShape.prepareMeshIncidence(input, input.verticesMm);
    const frame: IAutoMoviePlaneFrame = AutoMovieRecoveryGeometry.planeFrame(
      [0, 0, 0],
      input.axis,
      input.reference,
    );
    const physicalFrame: IAutoMovieRecoveryOrderedCuts["frame"] = {
      originMm: [...frame.origin],
      n: [...frame.n],
      u: [...frame.u],
      v: [...frame.v],
    };
    if (
      ![frame.n, frame.u, frame.v].every(
        (v: Readonly<AutoMovieVector3Tuple>): boolean =>
          Math.abs(Math.hypot(...v) - 1) < 1e-10,
      )
    )
      throw new Error("Ordered lineage requires an orthonormal frame");
    if (input.originalTriangleIds.length !== input.triangles.length)
      throw new Error("Original face mapping is not a complete injection");
    const inverse: Map<number, number> = new Map();
    for (let i: number = 0; i < input.originalTriangleIds.length; i++) {
      const id: number = input.originalTriangleIds[i]!;
      if (id < 0 || inverse.has(id))
        throw new Error("Original face mapping is not a complete injection");
      inverse.set(id, i);
    }
    function local(ids: readonly number[]): number[] {
      return ids.map((id: number): number => {
        const value: number | undefined = inverse.get(id);
        if (value === undefined)
          throw new Error(
            "Saved lineage contains a face outside the declared source selection",
          );
        return value;
      });
    }
    const heights: number[] = input.verticesMm.map(
      (p: Readonly<AutoMovieVector3Tuple>): number =>
        p[0] * frame.n[0] + p[1] * frame.n[1] + p[2] * frame.n[2],
    );
    const index: IAutoMovieRecoveryScalarIndex.ICreateResult =
      AutoMovieRecoveryScalarIndex.create(input.triangles, heights);
    const cut: (
      plane: IAutoMoviePlaneFrame,
      level: number,
      candidates?: readonly number[],
      select?: (triangle: number) => boolean,
    ) => IAutoMovieMeshPlaneContour[] = prepareCutExact(
      prepared.mesh,
      heights,
      true,
      true,
    );
    const sections: IAutoMovieRecoveryOrderedCuts["sections"] = [];
    const seen: Set<number> = new Set();
    for (const saved of input.savedSections) {
      if (
        seen.has(saved.coordinateMm) ||
        saved.sourceIdentity !== input.sourceIdentity ||
        saved.sourceSelectionIdentity !== input.sourceSelectionIdentity ||
        saved.exactCoordinateAliases !== input.exactCoordinateAliases ||
        JSON.stringify(saved.frame) !== JSON.stringify(physicalFrame)
      )
        throw new Error(
          "Saved ordered cut has a duplicate plane or foreign source/frame binding",
        );
      seen.add(saved.coordinateMm);
      const plane: IAutoMoviePlaneFrame = {
        ...frame,
        origin: [
          frame.n[0] * saved.coordinateMm,
          frame.n[1] * saved.coordinateMm,
          frame.n[2] * saved.coordinateMm,
        ],
      };
      const raw: IAutoMovieMeshPlaneContour[] = cut(
        plane,
        saved.coordinateMm,
        index.cut(saved.coordinateMm),
      );
      const bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
        AutoMovieRecoveryShape.bindSavedSectionCuts({
          saved: {
            ...saved,
            sourceLineage: saved.sourceLineage.map(
              (
                r: (typeof saved.sourceLineage)[number],
              ): (typeof saved.sourceLineage)[number] => ({
                ...r,
                sourceTriangleIds: local(r.sourceTriangleIds),
                ...(r.exactSourceTriangleIds === undefined
                  ? {}
                  : { exactSourceTriangleIds: local(r.exactSourceTriangleIds) }),
              }),
            ),
          },
          contours: raw,
          prepared,
          checkpoint: (): void => {},
        });
      if (!bound.success) throw new Error(bound.diagnostic);
      const contours: IAutoMovieRecoveryOrderedContour[] = raw.map(
        (
          c: (typeof raw)[number],
          contourIndex: number,
        ): IAutoMovieRecoveryOrderedContour => {
          const cumulative: number[] = [0];
          for (let i: number = 1; i < c.pts.length; i++)
            cumulative.push(
              cumulative.at(-1)! + distance(c.pts[i - 1]!.p, c.pts[i]!.p),
            );
          const expected: number = c.closed
            ? c.pts.length
            : Math.max(0, c.pts.length - 1);
          if ((c.orderedSegments?.length ?? 0) !== expected)
            throw new Error(
              "The official cutter omitted an ordered source segment",
            );
          const segments: IAutoMovieRecoveryOrderedContour["segments"] = (
            c.orderedSegments ?? []
          ).map(
            (
              s: NonNullable<typeof c.orderedSegments>[number],
              i: number,
            ): IAutoMovieRecoveryOrderedContour["segments"][number] => {
              const to: number = (i + 1) % c.pts.length;
              const startMm: number = cumulative[i]!;
              const endMm: number =
                to === 0
                  ? startMm + distance(c.pts[i]!.p, c.pts[0]!.p)
                  : cumulative[to]!;
              return {
                id: s.id,
                from: i,
                to,
                startMm,
                endMm,
                originalTriangleIds: s.sourceTriangleIds.map(
                  (id: number): number => input.originalTriangleIds[id]!,
                ),
              };
            },
          );
          const lineage: IAutoMovieRecoverySourceLineage =
            bound.value.sourceLineage[contourIndex]!;
          return {
            contourIndex,
            closed: c.closed,
            publication: { ...lineage.publication },
            sourceTriangleIds: lineage.sourceTriangleIds.map(
              (id: number): number => input.originalTriangleIds[id]!,
            ),
            exactSourceTriangleIds: lineage.exactSourceTriangleIds!.map(
              (id: number): number => input.originalTriangleIds[id]!,
            ),
            points: c.pts.map(
              (
                p: (typeof c.pts)[number],
              ): IAutoMovieRecoveryOrderedContour["points"][number] => ({
                p: [...p.p],
                a: p.a,
                b: p.b,
                t: p.t,
                ...(p.sourceEdges === undefined
                  ? {}
                  : {
                      sourceEdges: p.sourceEdges.map(
                        (
                          e: NonNullable<typeof p.sourceEdges>[number],
                        ): NonNullable<
                          IAutoMovieRecoveryOrderedContour["points"][number]["sourceEdges"]
                        >[number] => ({ ...e, pointMm: [...e.pointMm] }),
                      ),
                    }),
              }),
            ),
            cumulativePolylineMm: cumulative,
            totalPolylineMm: segments.at(-1)?.endMm ?? 0,
            segments,
          };
        },
      );
      sections.push({
        coordinateMm: saved.coordinateMm,
        observationIdentity: saved.observationIdentity,
        contours,
      });
    }
    return {
      name: input.name,
      sourceIdentity: input.sourceIdentity,
      sourceSelectionIdentity: input.sourceSelectionIdentity,
      frame: physicalFrame,
      sections,
    };
  }

  /**
   * Observe every contour on one fixed registered millimetre plane. A
   * collection name can prefix curve identities. The optional lineage observer
   * receives original supporting face addresses after local fitting, even for
   * refused contours. Observer exceptions propagate.
   */
  export function observeSection(
    input: IAutoMovieRecoverySectionObservation.IInput,
  ): IAutoMovieRecoverySectionObservation.IResult {
    const {
      coordinateMm,
      plane,
      contours,
      faceEdges,
      vertexFaces,
      orientation,
      policy,
    }: typeof input = input;
    let observations: number = 0,
      spans: number = 0;
    function edgeKey(a: number, b: number): string {
      return a < b ? `${a},${b}` : `${b},${a}`;
    }
    const loops: IAutoMovieContourLoft64.ISection["loops"][number][] = [];
    const section: IAutoMovieContourLoft64.ISection = { coordinateMm, loops };
    const report: IAutoMovieRecoveryMeshSections["reports"][number] = {
      coordinateMm,
      fits: [],
      open: [],
      isolatedContactsMm: [],
      diagnostics: [],
    };
    const supports: Set<number>[] = [];
    const faces: Set<number>[] = [],
      defects: Set<number>[] = [];
    for (let ci: number = 0; ci < contours.length; ci++) {
      const contour: (typeof contours)[number] = contours[ci]!;
      const faceSupport: Set<number> = AutoMovieRecoveryShape.collectContourFaceSupport(
        contour.pts,
        vertexFaces,
        faceEdges,
        edgeKey,
      );
      let publication: IAutoMovieRecoverySourceLineage["publication"] | undefined;

      /*
       * Current optional callback record; this alias makes no historical
       * parameter claim.
       */
      type Accepted = Parameters<NonNullable<typeof input.onAcceptedFit>>[0];
      const accepted: Accepted["spans"] | undefined =
        input.onAcceptedFit === undefined ? undefined : [];
      let acceptedFit: Accepted | undefined;
      let reversed: boolean = false;
      try {
        const points: AutoMovieVector3Tuple[] = contour.pts.map(
          (p: (typeof contour.pts)[number]): AutoMovieVector3Tuple => [...p.p],
        );
        if (points.length < (contour.closed ? 3 : 2)) {
          report.diagnostics.push(
            "Degenerate contour or isolated contact retained as unsupported",
          );
          for (const point of points) report.isolatedContactsMm.push(point);
          defects.push(faceSupport);
          continue;
        }
        let winding: 1 | -1 = 1;
        if (contour.closed) {
          winding = orientation(plane, contour) < 0 ? -1 : 1;
          // Fit closed curves in a common point order while retaining the source material side.
          const area: number = AutoMovieEnginePlanarArea.measureTuples(
            points.map((point: AutoMovieVector3Tuple): AutoMovieVector2Tuple =>
              AutoMovieRecoveryGeometry.to2(plane, point),
            ),
          );
          if (area < 0) {
            points.reverse();
            reversed = true;
          }
        }
        const corners: number[] = [];
        for (
          let i: number = contour.closed ? 0 : 1;
          i < points.length - (contour.closed ? 0 : 1);
          i++
        ) {
          const a: Readonly<AutoMovieVector3Tuple> =
              points[(i + points.length - 1) % points.length]!,
            b: Readonly<AutoMovieVector3Tuple> = points[i]!,
            c: Readonly<AutoMovieVector3Tuple> = points[(i + 1) % points.length]!;
          const u: number[] = b.map(
            (x: number, k: number): number => x - a[k]!,
          ),
            v: number[] = c.map((x: number, k: number): number => x - b[k]!);
          const cosine: number =
            u.reduce(
              (s: number, x: number, k: number): number => s + x * v[k]!,
              0,
            ) /
            (Math.hypot(...u) * Math.hypot(...v));
          if (
            (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI >=
            policy.cornerDegrees
          )
            corners.push(i);
        }
        const fit: IAutoMoviePolylineFit = AutoMovieRecoveryBezierFit.fit(
          {
            name: `${input.name ?? "section"}.${coordinateMm}.contour.${ci}`,
            pointsMm: points,
            closed: contour.closed,
            corners,
            toleranceMm: policy.toleranceMm,
            maxSpans: policy.maxSpans,
            parameterization: "chord",
          },
          input.onAcceptedFit === undefined
            ? undefined
            : (
                span: number,
                first: number,
                last: number,
                parameters: readonly number[],
              ): void => {
                accepted!.push({
                  span,
                  first,
                  last,
                  parameters: [...parameters],
                });
              },
        );
        if (accepted !== undefined)
          acceptedFit = { contourIndex: ci, reversed, spans: accepted };
        observations += points.length;
        spans += fit.curve.spans.length;
        if (contour.closed) {
          if (input.onSourceLineage)
            publication = {
              success: true,
              type: "closed",
              loopIndex: section.loops.length,
              curveName: fit.curve.name,
            };
          loops.push({
            curve: fit.curve,
            winding,
          });
          const { curve: _curve, ...quality }: IAutoMoviePolylineFit = fit;
          report.fits.push(quality);
          supports.push(
            new Set(
              contour.pts.flatMap(
                (p: (typeof contour.pts)[number]): number[] => [p.a, p.b],
              ),
            ),
          );
          faces.push(faceSupport);
        } else {
          if (input.onSourceLineage)
            publication = {
              success: true,
              type: "open",
              reportIndex: report.open.length,
              curveName: fit.curve.name,
            };
          report.open.push(fit);
          defects.push(faceSupport);
          report.diagnostics.push(
            "Open source contour: no surface bridge or cap is authorized for its slab component",
          );
        }
        if (!fit.toleranceMet)
          report.diagnostics.push(
            `Fitting tolerance unresolved for ${fit.curve.name}`,
          );
      } catch (failure: unknown) {
        if (input.onSourceLineage)
          publication = {
            success: false,
            type: "failed",
            diagnostic:
              failure instanceof Error ? failure.message : String(failure),
          };
        defects.push(faceSupport);
        report.diagnostics.push(
          `Contour ${ci} unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
        );
      } finally {
        input.onSourceLineage?.({
          coordinateMm,
          contourIndex: ci,
          sourceTriangleIds: [...faceSupport],
          ...(contour.exactSourceTriangleIds === undefined
            ? {}
            : { exactSourceTriangleIds: [...contour.exactSourceTriangleIds] }),
          publication: publication ?? { success: false, type: "degenerate" },
        });
        if (acceptedFit !== undefined) input.onAcceptedFit?.(acceptedFit);
      }
    }
    return { section, report, supports, faces, defects, observations, spans };
  }

  /**
   * Attach measured source components to observed section port identities. Use
   * complete retained cuts and requested registered millimetre bounds. Actual
   * segment and contact provenance establishes port support. Missing sections
   * or missing required exact evidence throw.
   */
  export function observeSourceSlabs(
    input: IAutoMovieRecoverySourceSlabsObservation.IInput,
  ): IAutoMovieRecoverySlabObservation[] {
    if (!input.pairs.length) return [];
    const region: (
      query: IAutoMovieRecoveryEventRegion.IQuery,
    ) => IAutoMovieRecoveryEventRegion.IResult = AutoMovieRecoveryObservation.createEventRegion(
      {
        verticesMm: input.prepared.mesh.vertices,
        triangles: input.prepared.mesh.triangles,
        canon: input.prepared.canon,
        heights: input.heights,
        incidence: input.exactCoordinateAliases ? "canonical" : "raw",
      },
    );
    const events: IAutoMovieMeshCriticalVertex[] = AutoMovieRecoveryGeometry.critical(
      input.prepared.mesh,
      input.axis,
      input.heights,
      "boundary-regular-path-v1",
    );
    const heights: number[] = [...new Set(input.heights)].sort(
      (a: number, b: number): number => a - b,
    );
    const records: IAutoMovieRecoverySlabObservation[] = [];
    for (const pair of input.pairs) {
      input.checkpoint?.();
      const ports: Array<IObserveRecoverySourceSlabsPort> = [];
      for (const side of ["before", "after"] as const) {
        const coordinateMm: number =
          side === "before" ? pair.beforeMm : pair.afterMm;
        const section: number = input.sectionCoordinatesMm.indexOf(
          coordinateMm,
        );
        if (section < 0)
          throw new Error("Source slab bound has no observed section");
        for (const record of input.publications) {
          if (record.coordinateMm !== coordinateMm) continue;
          if (record.exactSourceTriangleIds === undefined)
            throw new Error(
              "Source slab ports require actual cut-emitting faces",
            );
          const publication: IAutoMovieRecoverySourceLineage["publication"] =
            record.publication;
          const id: string = `${side}.section.${section}.contour.${record.contourIndex}`;
          const reference: (typeof ports)[number]["reference"] =
            publication.success && publication.type === "closed"
              ? { kind: "closed", section, curve: publication.loopIndex }
              : publication.success && publication.type === "open"
                ? { kind: "open", section, curve: publication.reportIndex }
                : { kind: "boundary", name: id };
          ports.push({ id, side, record, reference });
        }
      }
      const candidates: number[] = [
        ...new Set([
          ...input.index.slab(pair.beforeMm, pair.afterMm),
          ...input.index.cut(pair.beforeMm),
          ...input.index.cut(pair.afterMm),
        ]),
      ].sort((a: number, b: number): number => a - b);
      const observed: IAutoMovieRecoveryEventRegion.IResult = region({
        beforeMm: pair.beforeMm,
        afterMm: pair.afterMm,
        candidates,
        ports: ports.map(
          (
            port: (typeof ports)[number],
          ): IAutoMovieRecoveryEventRegion.IQuery["ports"][number] => ({
            id: port.id,
            side: port.side,
            reference: port.reference,
            faces: port.record.exactSourceTriangleIds!,
          }),
        ),
      });
      const record: IAutoMovieRecoverySlabObservation = {
        unit: "mm",
        axis: [...input.axis],
        criticalPolicy: "boundary-regular-path-v1",
        boundsMm: [pair.beforeMm, pair.afterMm],
        sourceIncidence: {
          incidence: observed.incidence,
          triangleOrdinalSpace: "input-triangles",
          vertexOrdinalSpace: "input-vertices",
          nodes: observed.nodes.map(
            (
              node: (typeof observed.nodes)[number],
            ): IAutoMovieRecoverySlabObservation["sourceIncidence"]["nodes"][number] => ({
              id: node.id,
              incidenceId: node.incidenceId,
              vertices: [...node.vertices],
              scalar: node.scalar,
            }),
          ),
          aliases: observed.aliases.map(
            (
              alias: (typeof observed.aliases)[number],
            ): IAutoMovieRecoverySlabObservation["sourceIncidence"]["aliases"][number] => ({
              ...alias,
            }),
          ),
          occurrences: observed.occurrences.map(
            (
              occurrence: (typeof observed.occurrences)[number],
            ): IAutoMovieRecoverySlabObservation["sourceIncidence"]["occurrences"][number] => ({
              ...occurrence,
            }),
          ),
        },
        components: [],
        ports: [],
        events: [],
        issues: [],
      };
      const occurrenceById: Map<string, (typeof observed.occurrences)[number]> =
        new Map(
          observed.occurrences.map(
            (
              row: (typeof observed.occurrences)[number],
            ): [string, (typeof observed.occurrences)[number]] => [row.id, row],
          ),
        );
      for (const port of observed.ports) {
        const owner: (typeof ports)[number] = ports.find(
          (candidate: (typeof ports)[number]): boolean =>
            candidate.id === port.id,
        )!;
        record.ports.push({
          id: port.id,
          side: owner.side,
          coordinateMm: owner.record.coordinateMm,
          contourIndex: owner.record.contourIndex,
          publication: { ...owner.record.publication },
          exactSourceTriangleIds: [...owner.record.exactSourceTriangleIds!],
          components: [...port.components],
          occurrences: [...port.occurrences],
          status: port.status,
          parameterCorrespondence: "contour-identity-only",
        });
      }
      for (const component of observed.components)
        record.components.push({
          id: component.id,
          sourceTriangleIds: [...component.faces],
          topology: { ...component.topology },
          cycles: component.cycles.map(
            (
              cycle: (typeof component.cycles)[number],
            ): IAutoMovieRecoverySlabObservation["components"][number]["cycles"][number] => {
              const words: Set<string> = new Set(
                cycle.occurrences.map(
                  (occurrence: (typeof cycle.occurrences)[number]): string =>
                    occurrence.id,
                ),
              );
              const sides: Set<"before" | "after" | "physical"> = new Set(
                cycle.occurrences.map(
                  (
                    occurrence: (typeof cycle.occurrences)[number],
                  ): "before" | "after" | "physical" =>
                    occurrenceById.get(occurrence.id)!.side,
                ),
              );
              return {
                side: sides.size === 1 ? [...sides][0]! : "mixed",
                orientation: cycle.orientation,
                portIds: observed.ports
                  .filter((port: (typeof observed.ports)[number]): boolean =>
                    port.occurrences.some((id: string): boolean => words.has(id)),
                  )
                  .map(
                    (port: (typeof observed.ports)[number]): string => port.id,
                  ),
                occurrenceCount: cycle.occurrences.length,
                nodes: [...cycle.nodes],
                occurrences: cycle.occurrences.map(
                  (
                    occurrence: (typeof cycle.occurrences)[number],
                  ): { id: string; direction: 1 | -1 } => ({ ...occurrence }),
                ),
              };
            },
          ),
          issueCodes: component.issueIds.map(
            (id: number): string => observed.issues[id]!.code,
          ),
        });
      for (const issue of observed.issues)
        record.issues.push({
          code: issue.code,
          sourceTriangleIds: [...issue.faces],
          components: observed.components
            .filter((component: (typeof observed.components)[number]): boolean =>
              component.issueIds.some(
                (id: number): boolean => observed.issues[id] === issue,
              ),
            )
            .map(
              (component: (typeof observed.components)[number]): number =>
                component.id,
            ),
          portIds: [...issue.ports],
        });
      const selected: IAutoMovieMeshCriticalVertex[] = events.filter(
        (event: (typeof events)[number]): boolean =>
          event.level >= pair.beforeMm && event.level <= pair.afterMm,
      );
      const diagnostics: string[] = [];
      const brackets: IAutoMovieRecoveryCriticalBracketsPreparation.IResult =
        AutoMovieRecoveryShape.prepareCriticalBrackets(
          selected,
          heights,
          pair.afterMm - pair.beforeMm,
          new Set(),
          diagnostics,
          [],
        );
      for (const event of selected) {
        const faces: ReadonlySet<number> =
          input.prepared.vertexFaces.get(event.vertex) ?? new Set();
        const components: number[] = observed.components
          .filter((component: (typeof observed.components)[number]): boolean =>
            component.faces.some((face: number): boolean => faces.has(face)),
          )
          .map(
            (component: (typeof observed.components)[number]): number =>
              component.id,
          );
        const bracket: (typeof brackets.bracketed)[number] | undefined =
          brackets.bracketed.find(
            (candidate: (typeof brackets.bracketed)[number]): boolean =>
              candidate.event === event,
          );
        const qualified: boolean =
          !brackets.unsupportedVertices.has(event.vertex) &&
          components.length === 1 &&
          observed.components[components[0]!]!.topology.manifold &&
          observed.components[components[0]!]!.topology.orientable === true &&
          observed.components[components[0]!]!.issueIds.length === 0;
        const eventDiagnostics: string[] = [];
        if (brackets.unsupportedVertices.has(event.vertex))
          eventDiagnostics.push(
            "PL event link, plateau or physical bracket remains unsupported",
          );
        if (components.length !== 1)
          eventDiagnostics.push(
            "Critical source star has no unique clipped two-dimensional component",
          );
        else if (!qualified && !brackets.unsupportedVertices.has(event.vertex))
          eventDiagnostics.push(
            "Incident source component has unresolved topology or incidence issues",
          );
        record.events.push({
          id: `source-critical.${event.vertex}`,
          coordinateMm: event.level,
          pointMm: [...event.p],
          lowerComponents: event.lower,
          upperComponents: event.upper,
          manifold: event.manifold,
          flat: event.flat,
          qualified,
          beforeMm: bracket?.before ?? null,
          afterMm: bracket?.after ?? null,
          components,
          diagnostics: eventDiagnostics,
        });
      }
      records.push(record);
      input.observe?.(record);
    }
    return records;
  }

  /**
   * Observe distal extrema and critical brackets from the original faces
   * supporting a supplied closed loop. Positions and levels are millimetres.
   * Report finite extremum ties and qualified tips separately. A source maximum
   * without a finite outward bound throws.
   */
  export function observeSourceTerminals(
    input: IAutoMovieRecoverySourceTerminalsObservation.IInput,
  ): IAutoMovieRecoverySourceTerminal[] {
    if (!input.seeds.length) return [];
    const { prepared, heights }: typeof input = input;
    const uniqueHeights: number[] = [...new Set(heights)].sort(
      (a: number, b: number): number => a - b,
    );
    const low: number = uniqueHeights[0]!,
      high: number = uniqueHeights[uniqueHeights.length - 1]!;
    if (high <= low)
      throw new Error("Terminal observation needs a source projection range");
    // The largest finite value has no finite successor to bound the half-space.
    if (high === Number.MAX_VALUE)
      throw new Error("Source maximum has no larger half-space bound");
    const upper: number = AutoMovieEngineMath.adjacentFloat64(high, true);
    const events: IAutoMovieMeshCriticalVertex[] = AutoMovieRecoveryGeometry.critical(
      prepared.mesh,
      input.axis,
      heights,
      "boundary-regular-path-v1",
    );
    const graph: (
      input: Omit<
        IAutoMovieRecoverySlabGraph.IObserveInput,
        "triangles" | "canon" | "heights"
      >,
    ) => IAutoMovieRecoverySlabConnectivityGroup[] =
      AutoMovieRecoverySlabGraph.prepare({
        triangles: prepared.mesh.triangles,
        canon: prepared.canon,
        heights,
      });
    const results: IAutoMovieRecoverySourceTerminal[] = [];
    for (const seed of input.seeds) {
      input.checkpoint?.();
      const record: IAutoMovieRecoverySourceTerminal = {
        seed: {
          coordinateMm: seed.coordinateMm,
          loopIndex: seed.loopIndex,
          curveName: seed.curveName,
        },
        singleTipQualified: false,
        maximum: null,
        events: [],
        coordinatesMm: [],
        diagnostics: [],
      };
      results.push(record);
      if (seed.coordinateMm >= high) {
        record.diagnostics.push(
          "Seed has no source projection strictly beyond its plane",
        );
        continue;
      }
      const vertices: number[] = [];
      const probes: ReadonlySet<number>[] = [];
      for (const [vertex, faces] of prepared.vertexFaces)
        if (heights[vertex]! > seed.coordinateMm) {
          vertices.push(vertex);
          probes.push(faces);
        }
      const groups: IAutoMovieRecoverySlabConnectivityGroup[] = graph({
        beforeMm: seed.coordinateMm,
        afterMm: upper,
        before: [seed.faces],
        after: [],
        defects: [],
        probes,
      });
      const incident: IAutoMovieRecoverySlabConnectivityGroup[] = groups.filter(
        (group: IAutoMovieRecoverySlabConnectivityGroup): boolean =>
          group.before.includes(0),
      );
      if (incident.length !== 1 || !incident[0]!.supported) {
        record.diagnostics.push(
          "Seed has no unique supported clipped distal source component",
          ...incident.flatMap(
            (group: IAutoMovieRecoverySlabConnectivityGroup): string[] =>
              group.reason ? [group.reason] : [],
          ),
        );
        continue;
      }
      const component: Set<number> = new Set(
        (incident[0]!.probes ?? []).map((i: number): number => vertices[i]!),
      );
      if (!component.size) {
        record.diagnostics.push(
          "Seeded distal component has no strictly distal source vertices",
        );
        continue;
      }
      let maximum: number = -Infinity;
      for (const vertex of component)
        maximum = Math.max(maximum, heights[vertex]!);
      const maxima: number[] = [...component].filter(
        (vertex: number): boolean => heights[vertex] === maximum,
      );
      record.maximum = {
        coordinateMm: maximum,
        pointsMm: maxima.map((vertex: number): [number, number, number] => [
          ...prepared.mesh.vertices[vertex]!,
        ]),
      };
      let boundaryEdges: number = 0;
      for (const [key, faces] of prepared.faceEdges) {
        const ends: number[] = key.split(",").map(Number);
        if (
          ends.some(
            (vertex: number): boolean =>
              component.has(vertex) && heights[vertex]! > seed.coordinateMm,
          ) &&
          faces.size !== 2
        )
          boundaryEdges++;
      }
      if (boundaryEdges)
        record.diagnostics.push(
          `Distal source component has ${boundaryEdges} boundary or nonmanifold original edges`,
        );
      const selected: IAutoMovieMeshCriticalVertex[] = events.filter(
        (event: IAutoMovieMeshCriticalVertex[][number]): boolean =>
          component.has(event.vertex),
      );
      const levels: Set<number> = new Set();
      const gaps: IAutoMovieRecoveryMeshSections["topologyGaps"] = [];
      const bracketed: IAutoMovieRecoveryCriticalBracketsPreparation.IResult =
        AutoMovieRecoveryShape.prepareCriticalBrackets(
          selected,
          uniqueHeights,
          high - low,
          levels,
          record.diagnostics,
          gaps,
        );
      for (let i: number = 0; i < selected.length; i++) {
        const event: (typeof selected)[number] = selected[i]!;
        const bracket: (typeof bracketed.bracketed)[number] | undefined =
          bracketed.bracketed.find(
            (candidate: (typeof bracketed.bracketed)[number]): boolean =>
              candidate.event === event,
          );
        const regular: boolean =
          !bracketed.unsupportedVertices.has(event.vertex) &&
          event.manifold &&
          !event.flat &&
          ((event.lower === 0 && event.upper === 1) ||
            (event.lower === 1 && event.upper === 0) ||
            (event.lower === 2 && event.upper === 2));
        record.events.push({
          name: `source-critical.${i}`,
          coordinateMm: event.level,
          pointMm: [...event.p],
          lowerComponents: event.lower,
          upperComponents: event.upper,
          manifold: event.manifold,
          flat: event.flat,
          regular,
          beforeMm: bracket?.before ?? null,
          afterMm: bracket?.after ?? null,
        });
        levels.add(event.level);
      }
      record.coordinatesMm = [...levels]
        .filter((coordinate: number): boolean => coordinate > seed.coordinateMm)
        .sort((a: number, b: number): number => a - b);
      const terminal:
        | IAutoMovieRecoverySourceTerminal["events"][number]
        | undefined = record.events.find(
        (event: IAutoMovieRecoverySourceTerminal["events"][number]): boolean =>
          event.coordinateMm === maximum &&
          event.lowerComponents === 1 &&
          event.upperComponents === 0 &&
          event.regular,
      );
      record.singleTipQualified =
        boundaryEdges === 0 &&
        maxima.length === 1 &&
        record.events.length === 1 &&
        terminal !== undefined;
      if (!record.singleTipQualified)
        record.diagnostics.push(
          "A single point cap is not qualified: preserve the observed extrema, branches, plateaus and unresolved source links",
        );
    }
    return results;
  }

  /**
   * Prepare fixed outer-collar coefficients from the declared fitted boundary
   * cubics. Use the registry's normalized UV interval addresses and millimetre
   * controls. An exterior leaf edge must stay inside one native boundary span.
   * Conflicting corner values or coefficient owners throw.
   */
  export function prepareChartLeafBoundary(
    input: IAutoMovieRecoveryChartLeafFit.IInput,
    registry: IAutoMovieRecoveryChartLeafControls.IResult,
  ): (Readonly<AutoMovieVector3Tuple> | null)[] {
    const controls: (Readonly<AutoMovieVector3Tuple> | null)[] = new Array(
        registry.controls,
      ).fill(null),
      endpoints: Map<string, Readonly<AutoMovieVector3Tuple>> = new Map();
    for (const edge of registry.edges) {
      if (edge.line !== 0 && edge.line !== 1) continue;
      const side: number =
        edge.axis === 0 ? (edge.line === 0 ? 0 : 2) : edge.line === 0 ? 3 : 1;
      const knots: readonly number[] = input.knots[side]!;
      const span: number =
        knots.findIndex(
          (end: number, i: number): boolean => i > 0 && edge.start < end,
        ) - 1;
      if (span < 0 || edge.end > knots[span + 1]!)
        throw new Error(
          "An outer collar edge crosses its canonical boundary cubic",
        );
      const start: number =
        (edge.start - knots[span]!) / (knots[span + 1]! - knots[span]!);
      const end: number =
        (edge.end - knots[span]!) / (knots[span + 1]! - knots[span]!);
      const original: [number, number, number][] = input.curves[
        side
      ]!.curve.spans[span]!.map(
        (p: Readonly<AutoMovieVector3Tuple>): [number, number, number] => [
          p[0],
          p[1],
          p[2],
        ],
      );
      const net: [number, number, number][] =
        AutoMovieEngineBernsteinSubdivision64.restrict(original, start, end);
      for (let k: number = 0; k < 4; k++) {
        let point: Readonly<AutoMovieVector3Tuple> = net[k]!;
        if (k === 0 || k === 3) {
          const phase: number = k === 0 ? edge.start : edge.end,
            local: number = k === 0 ? start : end;
          const uv: [number, number] =
              edge.axis === 0 ? [phase, edge.line] : [edge.line, phase],
            key: string = uv.join(":");
          const canonical: Readonly<AutoMovieVector3Tuple> =
            local === 0
              ? original[0]!
              : local === 1
                ? original[3]!
                : AutoMovieEngineBernsteinSubdivision64.split(
                    original,
                    local,
                  )[0][3]!;
          const old: Readonly<AutoMovieVector3Tuple> | undefined =
            endpoints.get(key);
          if (
            old &&
            (uv[0] === 0 || uv[0] === 1) &&
            (uv[1] === 0 || uv[1] === 1) &&
            old.some((x: number, axis: number): boolean => x !== canonical[axis])
          )
            throw new Error(
              "Authoritative chart curves disagree at a shared corner",
            );
          point = old ?? canonical;
          endpoints.set(key, point);
        }
        const id: number = edge.controlIds[k]!,
          old: Readonly<AutoMovieVector3Tuple> | null = controls[id]!;
        if (
          old &&
          old.some((x: number, axis: number): boolean => x !== point[axis])
        )
          throw new Error("A fixed collar coefficient has conflicting owners");
        controls[id] = point;
      }
    }
    return controls;
  }

  /**
   * Replace eligible critical sweep levels with neighboring brackets. Levels
   * and step use millimetres. Return the selected brackets and source vertices
   * that remain unsupported. Flat or unresolved local topology retains a
   * diagnostic.
   */
  export function prepareCriticalBrackets(
    criticals: IAutoMovieMeshCriticalVertex[],
    heights: readonly number[],
    stepMm: number,
    levels: Set<number>,
    diagnostics: string[],
    topologyGaps: IAutoMovieRecoveryMeshSections["topologyGaps"],
  ): IAutoMovieRecoveryCriticalBracketsPreparation.IResult {
    const unsupportedVertices: Set<number> = new Set();

    interface IBracketedItem {
      event: (typeof criticals)[number];
      before: number;
      after: number;
    }
    const bracketed: IBracketedItem[] = [];
    for (const event of criticals) {
      let lo: number = 0,
        hi: number = heights.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >> 1;
        if (heights[mid]! < event.level) lo = mid + 1;
        else hi = mid;
      }
      const epsilon: number = Math.min(
        stepMm / 100,
        (event.level - (heights[lo - 1] ?? event.level - stepMm)) / 4,
        ((heights[lo + 1] ?? event.level + stepMm) - event.level) / 4,
      );
      if (epsilon <= 4e-9) {
        const reason: string = `Unresolved critical precision at ${event.level} mm`;
        diagnostics.push(reason);
        unsupportedVertices.add(event.vertex);
        topologyGaps.push({
          beforeMm: event.level - stepMm / 100,
          afterMm: event.level + stepMm / 100,
          reason,
        });
        continue;
      }
      const before: number = event.level - epsilon,
        after: number = event.level + epsilon;
      levels.add(before);
      levels.add(after);
      bracketed.push({ event, before, after });
      const simple: boolean =
        (event.lower === 0 && event.upper === 1) ||
        (event.lower === 1 && event.upper === 0) ||
        (event.lower === 2 && event.upper === 2);
      if (event.flat || !event.manifold || !simple) {
        const reason: string = `Unresolved ${event.flat ? "plateau" : !event.manifold ? "unqualified non-cycle link" : "higher-order critical link"} at ${event.level} mm`;
        diagnostics.push(reason);
        topologyGaps.push({ beforeMm: before, afterMm: after, reason });
        unsupportedVertices.add(event.vertex);
      }
    }
    // Critical bracket cuts replace nominal stations inside their physical interval.
    // Their incident loop numbers therefore address the actual adjacent saved pair.
    for (const bracket of bracketed)
      for (const level of levels)
        if (level > bracket.before && level < bracket.after) levels.delete(level);
    return { unsupportedVertices, bracketed };
  }

  /**
   * Choose a stable starting occurrence on an oriented private disk boundary
   * and measure its four physical perimeter quarters. Positions and measured
   * offsets use millimetres. Use the supplied corner threshold in degrees and
   * preserve the boundary's coherent direction.
   */
  export function prepareDiskBoundary(
    input: IAutoMovieRecoveryDiskChart.IInput,
    fail: (reason: string) => never,
  ): IAutoMovieRecoveryDiskBoundaryPreparation.IResult {
    const turns: number[] = input.boundaryCycle.map(
      (id: number, i: number): number => {
        const previous: Readonly<AutoMovieVector3Tuple> =
            input.verticesMm[
              input.boundaryCycle[
                (i + input.boundaryCycle.length - 1) % input.boundaryCycle.length
              ]!
            ]!,
          p: Readonly<AutoMovieVector3Tuple> = input.verticesMm[id]!,
          next: Readonly<AutoMovieVector3Tuple> =
            input.verticesMm[
              input.boundaryCycle[(i + 1) % input.boundaryCycle.length]!
            ]!;
        const a: number[] = p.map(
            (x: number, k: number): number => x - previous[k]!,
          ),
          b: number[] = next.map((x: number, k: number): number => x - p[k]!);
        const la: number = Math.hypot(...a),
          lb: number = Math.hypot(...b);
        if (la <= 0 || lb <= 0)
          fail("a physical boundary edge is collapsed or unrepresentable");
        for (let k: number = 0; k < 3; k++) {
          a[k] = a[k]! / la;
          b[k] = b[k]! / lb;
        }
        const cross: number = Math.hypot(
          a[1]! * b[2]! - a[2]! * b[1]!,
          a[2]! * b[0]! - a[0]! * b[2]!,
          a[0]! * b[1]! - a[1]! * b[0]!,
        );
        return (
          (Math.atan2(
            cross,
            a.reduce(
              (sum: number, x: number, k: number): number => sum + x * b[k]!,
              0,
            ),
          ) *
            180) /
          Math.PI
        );
      },
    );
    const features: number[] = turns
      .map((turn: number, i: number): number =>
        turn >= input.cornerDegrees ? i : -1,
      )
      .filter((i: number): boolean => i >= 0);
    const candidates: number[] = features.length
      ? features
      : input.boundaryCycle.map((_: number, i: number): number => i);
    const words: string[] = input.boundaryCycle.map(
      (id: number): string => input.vertexKeys[id]!,
    );
    const alphabet: Map<string, number> = new Map(
      [...new Set(words)]
        .sort(AutoMovieEngineText.compareCodeUnits)
        .map((key: string, i: number): [string, number] => [key, i]),
    );
    let ranks: number[] = words.map(
      (key: string): number => alphabet.get(key)!,
    );
    // Doubling ranks compares whole cyclic key words without choosing an ordinal.
    // Coherent boundary direction is part of the input; reversing a cut boundary
    // can choose a different occurrence of a repeated physical anchor key.
    for (let span: number = 1; span < words.length; span *= 2) {
      function compare(a: number, b: number): number {
        return (
          ranks[a]! - ranks[b]! ||
          ranks[(a + span) % words.length]! - ranks[(b + span) % words.length]!
        );
      }
      const order: number[] = words
          .map((_: string, i: number): number => i)
          .sort(compare),
        next: number[] = new Array(words.length);
      let rank: number = 0;
      next[order[0]!] = rank;
      for (let i: number = 1; i < order.length; i++) {
        if (compare(order[i - 1]!, order[i]!) !== 0) rank++;
        next[order[i]!] = rank;
      }
      ranks = next;
    }
    let anchor: number = candidates[0]!;
    for (const i of candidates) {
      const greaterTurn: boolean =
          features.length > 0 && turns[i]! > turns[anchor]!,
        tiedTurn: boolean = !features.length || turns[i] === turns[anchor];
      if (greaterTurn || (tiedTurn && ranks[i]! < ranks[anchor]!)) anchor = i;
    }
    if (
      candidates.some(
        (i: number): boolean =>
          i !== anchor &&
          (!features.length || turns[i] === turns[anchor]) &&
          ranks[i] === ranks[anchor],
      )
    )
      fail(
        "the physical boundary key-word cannot distinguish tied anchor occurrences",
      );
    const cycle: number[] = input.boundaryCycle.map(
      (_: number, i: number): number =>
        input.boundaryCycle[(anchor + i) % input.boundaryCycle.length]!,
    );
    const lengths: number[] = cycle.map((id: number, i: number): number =>
      Math.hypot(
        ...input.verticesMm[id]!.map(
          (x: number, k: number): number =>
            input.verticesMm[cycle[(i + 1) % cycle.length]!]![k]! - x,
        ),
      ),
    );
    // Exact dyadic addition keeps the quarter targets and canonical edge fractions
    // independent of floating-point summation order and source-array numbering.
    // Edge lengths are nonnegative, so the shared signed decoder's significands
    // are the unsigned ones.
    const parts: IAutoMovieBinary64Dyadic[] = lengths.map(
      (length: number): IAutoMovieBinary64Dyadic =>
        AutoMovieEngineMath.decomposeFiniteBinary64(length),
    ),
      exponent: number = parts.reduce(
        (minimum: number, part: IAutoMovieBinary64Dyadic): number =>
          Math.min(minimum, part.exponent),
        Infinity,
      );
    const units: bigint[] = parts.map(
        (part: IAutoMovieBinary64Dyadic): bigint =>
          part.significand << BigInt(part.exponent - exponent),
      ),
      total: bigint = units.reduce(
        (sum: bigint, value: bigint): bigint => sum + value,
        0n,
      );
    function scaled(value: bigint): IPrepareRecoveryDiskBoundaryScaledResult {
      const shift: number = Math.max(0, value.toString(2).length - 53);
      return { mantissa: Number(value >> BigInt(shift)), shift };
    }
    const perimeterParts: IPrepareRecoveryDiskBoundaryScaledResult =
        scaled(total),
      perimeterMm: number =
        perimeterParts.mantissa * 2 ** (exponent + perimeterParts.shift),
      quarterMm: number = perimeterMm / 4;
    if (perimeterMm <= 0 || quarterMm <= 0)
      fail("physical boundary perimeter is unrepresentable");
    return {
      turns,
      features,
      anchor,
      cycle,
      units,
      total,
      scaled,
      perimeterMm,
      quarterMm,
    };
  }

  /**
   * Prepare a common row domain for admitted calibrated silhouette supports.
   * Keep each supplied measured row inside the common millimetre interval. A
   * view's missing stations interpolate only within its measured domain. Reject
   * invalid views, a deficient shared interval or an exceeded row budget.
   */
  export function prepareImageSupports(
    observation: IAutoMovieRecoveryImageObservation,
    limits: IAutoMovieRecoveryImageSupportsPreparation.ILimits,
  ): IAutoMovieRecoveryImageSupportsPreparation.IResult {
    if (
      !observation.objectId.trim() ||
      !observation.frame.trim() ||
      limits.maxViews < 1 ||
      limits.maxRows < 1 ||
      observation.views.length < 3 ||
      observation.views.length > limits.maxViews
    )
      throw new Error(
        "invalid-image-support: named observation, three to maxViews views and positive budgets required",
      );
    const names: Set<string> = new Set();
    let rowCount: number = 0,
      lower: number = -Infinity,
      upper: number = Infinity;
    for (let index: number = 0; index < observation.views.length; index++) {
      const view: IAutoMovieRecoveryImageObservation["views"][number] =
        observation.views[index];
      if (
        !view ||
        !view.id ||
        names.has(view.id) ||
        !/^[a-f0-9]{64}$/i.test(view.sourceSha256) ||
        !view.pixelProvenance ||
        view.width < 1 ||
        view.height < 1 ||
        !view.camera ||
        view.camera.type !== "horizontal-orthographic" ||
        view.camera.calibration !== "supplied" ||
        view.camera.pixelPitchMm <= 0 ||
        view.camera.principalPointPx.length !== 2 ||
        view.quantizationMm !== view.camera.pixelPitchMm / 2 ||
        view.rows.length < 4
      )
        throw new Error(
          `invalid-observation: supplied camera and dense support rows required at ${index}`,
        );
      rowCount += view.rows.length;
      if (rowCount > limits.maxRows)
        throw new Error("budget-exhausted: observed rows exceed maxRows");
      names.add(view.id);
      const chart: IAutoMovieRecoveryImageChartAssert.IResult =
        AutoMovieRecoveryShape.assertImageChart(view);
      for (let row: number = 0; row < view.rows.length; row++) {
        const current: (typeof view.rows)[number] = view.rows[row];
        if (
          !current ||
          current.lowerMm >= current.upperMm ||
          (row > 0 && view.rows[row - 1].yMm >= current.yMm)
        )
          throw new Error(
            "invalid-observation: ordered, positive-width support rows required",
          );
        chart.assertRow(current, row > 0 ? view.rows[row - 1] : undefined);
      }
      lower = Math.max(lower, view.rows[0].yMm);
      upper = Math.min(upper, view.rows.at(-1)!.yMm);
    }
    if (lower >= upper)
      throw new Error(
        "missing-common-support: views have no shared physical station interval",
      );
    const directions: IPrepareRecoveryImageSupportsDirection[] =
      observation.views.map(
        (
          view: IAutoMovieRecoveryImageObservation["views"][number],
        ): { c: number; s: number } => ({
          c: Math.cos(view.camera.azimuthRadians),
          s: Math.sin(view.camera.azimuthRadians),
        }),
      );
    const stations: number[] = [
      ...new Set(
        observation.views.flatMap(
          (view: IAutoMovieRecoveryImageObservation["views"][number]): number[] =>
            view.rows
              .filter(
                (row: (typeof view.rows)[number]): boolean =>
                  row.yMm >= lower && row.yMm <= upper,
              )
              .map((row: (typeof view.rows)[number]): number => row.yMm),
        ),
      ),
    ].sort((a: number, b: number): number => a - b);
    if (stations.length < 4)
      throw new Error(
        "insufficient-common-support: four common-domain stations required",
      );
    const supports: IPrepareRecoveryImageSupportsSupportItem[][] =
      observation.views.map(
        (
          view: IAutoMovieRecoveryImageObservation["views"][number],
        ): { lowerMm: number; upperMm: number }[] => {
          let cursor: number = 0;
          return stations.map(
            (station: number): { lowerMm: number; upperMm: number } => {
              while (
                cursor + 1 < view.rows.length &&
                view.rows[cursor + 1].yMm < station
              )
                cursor++;
              const a: (typeof view.rows)[number] = view.rows[cursor],
                b: (typeof view.rows)[number] =
                  view.rows[Math.min(cursor + 1, view.rows.length - 1)];
              const t: number =
                a.yMm === b.yMm ? 0 : (station - a.yMm) / (b.yMm - a.yMm);
              return {
                lowerMm: a.lowerMm * (1 - t) + b.lowerMm * t,
                upperMm: a.upperMm * (1 - t) + b.upperMm * t,
              };
            },
          );
        },
      );
    return { lower, upper, directions, stations, supports };
  }

  /**
   * Prepare source vertex aliases and face incidence for an indexed observed
   * mesh. With coordinate aliases disabled, original vertex addresses stay
   * independent. Enable them only to join exactly equal positions. Return
   * original-face edge and vertex support.
   */
  export function prepareMeshIncidence(
    input: Pick<IAutoMovieRecoveryInput, "triangles" | "exactCoordinateAliases">,
    vertices: IAutoMovieRecoveryInput["verticesMm"],
  ): IAutoMovieRecoveryMeshIncidencePreparation.IResult {
    const aliases: Map<string, number> = new Map();
    const canon: Int32Array = Int32Array.from(
      vertices.map((p: Readonly<AutoMovieVector3Tuple>, i: number): number => {
        if (!input.exactCoordinateAliases) return i;
        const key: string = JSON.stringify(p);
        if (!aliases.has(key)) aliases.set(key, i);
        return aliases.get(key)!;
      }),
    );
    const mesh: IPrepareRecoveryMeshIncidenceMesh = {
      vertices,
      triangles: input.triangles,
      canon,
    };
    const faceEdges: Map<string, Set<number>> = new Map();
    const vertexFaces: Map<number, Set<number>> = new Map();
    function edgeKey(a: number, b: number): string {
      return a < b ? `${a},${b}` : `${b},${a}`;
    }
    for (let ti: number = 0; ti < mesh.triangles.length; ti++) {
      const t: [number, number, number] = mesh.triangles[ti]!;
      for (let k: number = 0; k < 3; k++) {
        const a: number = canon[t[k]!]!,
          b: number = canon[t[(k + 1) % 3]!]!;
        const key: string = edgeKey(a, b);
        if (!faceEdges.has(key)) faceEdges.set(key, new Set());
        if (!vertexFaces.has(a)) vertexFaces.set(a, new Set());
        faceEdges.get(key)!.add(ti);
        vertexFaces.get(a)!.add(ti);
      }
    }
    return { aliases, canon, mesh, faceEdges, vertexFaces, edgeKey };
  }

  /**
   * Split private map chords whose fixed endpoints lie on the same side of the
   * unit square. Insert one free map vertex at each source-PL midpoint in
   * millimetres. Keep both incident orientations and the original observed
   * boundary paths. Invalid incidence or a nonrepresentable subdivision
   * throws.
   */
  export function refineChartBoundaryChords(
    input: IAutoMovieRecoveryChartBoundaryChordsRefinement.IInput,
  ): IAutoMovieRecoveryChartBoundaryChordsRefinement.IResult {
    const verticesMm: Readonly<AutoMovieVector3Tuple>[] = input.verticesMm.map(
        (
          point: Readonly<AutoMovieVector3Tuple>,
        ): Readonly<AutoMovieVector3Tuple> => [...point],
      ),
      vertexKeys: string[] = [...input.vertexKeys];
    let triangles: [number, number, number][] = input.triangles.map(
      (triangle: readonly [number, number, number]): [number, number, number] => [
        ...triangle,
      ],
    );
    function key(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    const sides: Set<number>[] = input.sides.map(
      (side: readonly number[]): Set<number> => new Set(side),
    ),
      boundary: Set<string> = new Set();
    for (const side of input.sides)
      for (let i: number = 1; i < side.length; i++)
        boundary.add(key(side[i - 1]!, side[i]!));
    const edges: Map<string, IRefineRecoveryChartBoundaryChordsEdgesEntry> =
      new Map();
    for (const triangle of triangles)
      for (let i: number = 0; i < 3; i++) {
        const a: number = triangle[i]!,
          b: number = triangle[(i + 1) % 3]!,
          id: string = key(a, b),
          old: IRefineRecoveryChartBoundaryChordsOld | undefined = edges.get(
            id,
          );
        if (old) old.count++;
        else edges.set(id, { a, b, count: 1 });
      }
    const midpoints: Map<string, number> = new Map();
    for (const [id, edge] of edges)
      if (
        !boundary.has(id) &&
        sides.some(
          (side: Set<number>): boolean => side.has(edge.a) && side.has(edge.b),
        )
      ) {
        if (edge.count !== 2)
          throw new Error(
            "A private fixed-side interior chord must have exactly two coherent incidents",
          );
        const first: number =
            vertexKeys[edge.a]! < vertexKeys[edge.b]! ? edge.a : edge.b,
          second: number = first === edge.a ? edge.b : edge.a;
        const a: Readonly<AutoMovieVector3Tuple> = verticesMm[first]!,
          b: Readonly<AutoMovieVector3Tuple> = verticesMm[second]!,
          point: Readonly<AutoMovieVector3Tuple> = [
            a[0] + (b[0] - a[0]) / 2,
            a[1] + (b[1] - a[1]) / 2,
            a[2] + (b[2] - a[2]) / 2,
          ];
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (
          point.some((value: number): boolean => Math.abs(value) === Infinity) ||
          point.every((value: number, k: number): boolean => value === a[k]) ||
          point.every((value: number, k: number): boolean => value === b[k])
        )
          throw new Error(
            "A private chord midpoint is not representable distinctly",
          );
        const midpoint: number = verticesMm.length;
        verticesMm.push(point);
        vertexKeys.push(
          `private-chord-midpoint:${JSON.stringify([vertexKeys[first], vertexKeys[second]])}`,
        );
        midpoints.set(id, midpoint);
      }
    const output: [number, number, number][] = [];
    for (const triangle of triangles) {
      let children: [number, number, number][] = [triangle];
      for (let i: number = 0; i < 3; i++) {
        const id: string = key(triangle[i]!, triangle[(i + 1) % 3]!),
          midpoint: number | undefined = midpoints.get(id);
        if (midpoint === undefined) continue;
        const next: [number, number, number][] = [];
        for (const child of children) {
          const at: number = child.findIndex(
            (vertex: number, k: number): boolean =>
              key(vertex, child[(k + 1) % 3]!) === id,
          );
          if (at < 0) next.push(child);
          else {
            const x: number = child[at]!,
              y: number = child[(at + 1) % 3]!,
              z: number = child[(at + 2) % 3]!;
            next.push([x, midpoint, z], [midpoint, y, z]);
          }
        }
        children = next;
      }
      output.push(...children);
    }
    triangles = output;
    return {
      verticesMm,
      triangles,
      vertexKeys,
      subdividedChords: midpoints.size,
    };
  }
}

interface IAssertRecoveryImageChartAssertRow {
  yMm: number;
  lowerMm: number;
  upperMm: number;
}

interface IAssertRecoveryImageChartAssertRowPrevious {
  yMm: number;
  lowerMm: number;
  upperMm: number;
}

function validFaces(value: readonly number[], count: number): boolean {
  return (
    Array.from(value).every(
      (face: number): boolean => face >= 0 && face < count,
    ) && new Set(value).size === value.length
  );
}

function sameSet(
  values: readonly number[],
  target: ReadonlySet<number>,
): boolean {
  return (
    values.length === target.size &&
    values.every((value: number): boolean => target.has(value))
  );
}

interface IBindRecoverySavedSectionCutsRefuseResult {
  success: false;
  diagnostic: string;
}

interface IExtractRecoveryMeshSectionsCacheEntry {
  section: IAutoMovieContourLoft64.ISection;
  report: IAutoMovieRecoveryMeshSections["reports"][number];
  supports: Set<number>[];
  faces: Set<number>[];
  defects: Set<number>[];
}

/*
 * Measure a chord between two registered observation points in mm. Math.hypot
 * limits intermediate sum overflow but is not exact arithmetic; extreme finite
 * inputs can still produce Infinity, which this helper does not independently
 * refuse. No approximation or coordinate correction occurs.
 */
function distance(
  a: Readonly<AutoMovieVector3Tuple>,
  b: Readonly<AutoMovieVector3Tuple>,
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

interface IObserveRecoverySourceSlabsPort {
  id: string;
  side: "before" | "after";
  record: IAutoMovieRecoverySourceLineage;
  reference: IAutoMovieRecoveryEventRegion.IQuery["ports"][number]["reference"];
}

interface IPrepareRecoveryDiskBoundaryScaledResult {
  mantissa: number;
  shift: number;
}

interface IPrepareRecoveryImageSupportsDirection {
  c: number;
  s: number;
}

interface IPrepareRecoveryImageSupportsSupportItem {
  lowerMm: number;
  upperMm: number;
}

interface IPrepareRecoveryMeshIncidenceMesh {
  vertices: IAutoMovieRecoveryInput["verticesMm"];
  triangles: IAutoMovieRecoveryInput["triangles"];
  canon: Int32Array;
}

interface IRefineRecoveryChartBoundaryChordsEdgesEntry {
  a: number;
  b: number;
  count: number;
}

interface IRefineRecoveryChartBoundaryChordsOld {
  a: number;
  b: number;
  count: number;
}
