import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryAtlasObservation,
  IAutoMovieRecoveryAtlasObservationCreases,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryAtlasObservationSource,
  IAutoMovieRecoveryChartAssembly,
  IAutoMovieRecoveryChartBoundary,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryPendingChartObservation,
  IAutoMovieRecoveryRefusal,
} from "../contracts";

import {
  createRecoveryChartBoundary,
} from "../chart-boundaries/createRecoveryChartBoundary";
import { readRecoveryRefusal } from "../operation-results/readRecoveryRefusal";
import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import {
  computeRecoveryAtlasObservationNormals,
} from "./computeRecoveryAtlasObservationNormals";
import { observeRecoveryAtlasChart } from "./observeRecoveryAtlasChart";
import { observeRecoveryAtlasCreases } from "./observeRecoveryAtlasCreases";
import { observeRecoveryAtlasFeatures } from "./observeRecoveryAtlasFeatures";
import {
  prepareRecoveryAtlasObservationSource,
} from "./prepareRecoveryAtlasObservationSource";
import { publishRecoveryAtlasObservation } from "./publishRecoveryAtlasObservation";
import { settleRecoveryAtlasInput } from "./settleRecoveryAtlasInput";

/**
 * Fit the selected registered source interval domain as private charts with
 * shared physical boundaries.
 */
export function observeRecoveryAtlas(
  given: IAutoMovieRecoveryAtlasObservationInput,
  observe?: ((record: object) => void) | undefined,
): IAutoMovieRecoveryAtlasObservation {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const input: IAutoMovieRecoveryAtlasObservationInput = settleRecoveryAtlasInput(
    given,
    found,
  );
  const {
    order,
    selection,
    heights,
    region,
    index,
  }: IAutoMovieRecoveryAtlasObservationSource.IResult =
    prepareRecoveryAtlasObservationSource(input);
  const controls: IAutoMovieBicubicAtlasGeometry["controls"] = [],
    patches: IAutoMovieBicubicAtlasGeometry["patches"] = [],
    charts: IAutoMovieRecoveryAtlasObservation.IChartReport[] = [],
    privateLedger: IAutoMovieRecoveryAtlasObservation.ILedgerEntry[] = [];
  const boundaryOwner: IAutoMovieRecoveryChartBoundary.IResult =
    createRecoveryChartBoundary({
      toleranceMm: input.toleranceMm,
      maxSpans: input.maxSpans,
      cornerDegrees: input.cornerDegrees,
    });
  const fittedCharts: IAutoMovieRecoveryChartAssembly.ICharts[number][] = [];
  const pending: IAutoMovieRecoveryPendingChartObservation[] = [],
    failedSelectedComponents: Set<string> = new Set();
  const inventory: IObserveRecoveryAtlasInventoryItem[] = [];
  const sourceNormals: number[][] = computeRecoveryAtlasObservationNormals(
    input,
  );
  let visitedIntervals: number = 0,
    visitedComponents: number = 0,
    unsupportedComponents: number = 0;
  const visitedIntervalIds: number[] = [];
  const representedFaces: Set<number> = new Set(),
    encounteredFaces: Set<number> = new Set();
  const planeOwners: Map<string, number> = new Map();
  const flatFaces: Set<number> = new Set();
  const priorityFaces: Set<number> = new Set(input.priorityFaces ?? []);
  for (const interval of selection.intervals) {
    if (
      visitedIntervals >= input.maxIntervals ||
      pending.length >= input.maxCharts
    )
      break;
    const beforeMm: number = input.levelsMm[interval]!,
      afterMm: number = input.levelsMm[interval + 1]!;
    const candidates: number[] = [
      ...new Set([
        ...index.slab(beforeMm, afterMm),
        ...index.cut(beforeMm),
        ...index.cut(afterMm),
      ]),
    ].sort((a: number, b: number): number => a - b);
    // A face that lies in a level plane is seen from both sides of the plane
    // and belongs to the interval that is visited first.
    const observed: IAutoMovieRecoveryEventRegion.IResult = region({
      beforeMm,
      afterMm,
      candidates: candidates.filter(
        (face: number): boolean => !flatFaces.has(face),
      ),
      ports: [],
    });
    visitedIntervals++;
    visitedIntervalIds.push(interval);
    const byRaw: Map<string, string> = new Map(
      observed.nodes.map(
        (node: (typeof observed.nodes)[number]): [string, string] => [
          node.id,
          node.incidenceId,
        ],
      ),
    );
    const nodes: Map<string, (typeof observed.nodes)[number]> = new Map();
    for (const node of observed.nodes)
      if (!nodes.has(node.incidenceId)) nodes.set(node.incidenceId, node);
    for (const cell of observed.cells) encounteredFaces.add(cell.face);
    const outcomes: object[] = [];
    const componentOrder: (typeof observed.components)[number][] = [
      ...observed.components,
    ].sort(
      (
        a: (typeof observed.components)[number],
        b: (typeof observed.components)[number],
      ): number =>
        Number(
          b.faces.some((face: number): boolean => priorityFaces.has(face)),
        ) -
          Number(
            a.faces.some((face: number): boolean => priorityFaces.has(face)),
          ) || a.id - b.id,
    );
    const creases = observeRecoveryAtlasCreases(observed);
    for (const component of componentOrder) {
      visitedComponents++;
      const name: string = `chart.${interval}.${component.id}`;
      let reason: string | null = null;
      const reasons: string[] = [];
      let chartFindings: Extract<ReturnType<typeof observeRecoveryAtlasChart>, { success: false }>["errors"] | undefined;
      const codes: Set<AutoMovieRecoveryRefusalCode> = new Set();
      function mark(value: string, code: AutoMovieRecoveryRefusalCode): void {
        reasons.push(value);
        codes.add(code);
        reason ??= value;
      }
      const supportedTopology: boolean =
        component.topology.manifold &&
        component.topology.orientable === true &&
        component.cycles.every(
          (cycle: (typeof component.cycles)[number]): boolean =>
            cycle.orientation === "coherent",
        );
      if (pending.length >= input.maxCharts)
        mark("chart-work-prefix-exhausted", "limit");
      else if (!supportedTopology)
        mark(
          "component-is-not-an-orientable-surface",
          "topology",
        );
      else if (
        component.cells.some(
          (id: number): boolean =>
            observed.cells[id]!.sourceGeometryRank !== 2,
        )
      )
        mark("component-holds-a-face-without-area", "collapsed");
      const {
        creaseFaces,
        featureEdges,
      }: IAutoMovieRecoveryAtlasObservationCreases.IResult =
        creases({
          input,
          component,
          sourceNormals,
          byRaw,
          mark,
          reason,
        });
      if (!reason)
        try {
          const vertexIds: string[] = [
            ...new Set(
              component.cells.flatMap((id: number): string[] =>
                observed.cells[id]!.nodes.map(
                  (raw: string): string => byRaw.get(raw)!,
                ),
              ),
            ),
          ];
          const slots: Map<string, number> = new Map(
            vertexIds.map((id: string, i: number): [string, number] => [id, i]),
          );
          const positions: Readonly<AutoMovieVector3Tuple>[] = vertexIds.map(
            (id: string): Readonly<AutoMovieVector3Tuple> => {
              const node: (typeof observed.nodes)[number] = nodes.get(id)!;
              if (node.vertices.length === 1)
                return input.verticesMm[node.vertices[0]!]!;
              const a: number = node.vertices[0]!,
                b: number = node.vertices[1]!,
                t: number =
                  (node.scalar - heights[a]!) / (heights[b]! - heights[a]!);
              const from: Readonly<AutoMovieVector3Tuple> =
                  input.verticesMm[a]!,
                to: Readonly<AutoMovieVector3Tuple> = input.verticesMm[b]!;
              return [
                from[0] + (to[0] - from[0]) * t,
                from[1] + (to[1] - from[1]) * t,
                from[2] + (to[2] - from[2]) * t,
              ];
            },
          );
          const triangles: [number, number, number][] = [];
          const triangleSourceFaces: number[] = [];
          for (const id of component.cells) {
            const cell: (typeof observed.cells)[number] = observed.cells[id]!,
              polygon: number[] = cell.nodes.map(
                (raw: string): number => slots.get(byRaw.get(raw)!)!,
              );
            if (cell.orientationFlip) polygon.reverse();
            for (let k: number = 1; k + 1 < polygon.length; k++) {
              triangles.push([polygon[0]!, polygon[k]!, polygon[k + 1]!]);
              triangleSourceFaces.push(cell.face);
            }
          }
          if (featureEdges.length) {
            observeRecoveryAtlasFeatures({
              input,
              name,
              positions,
              triangles,
              vertexIds,
              slots,
              component,
              interval,
              beforeMm,
              afterMm,
              pending,
              inventory,
              outcomes,
              triangleSourceFaces,
              featureEdges,
              failedSelectedComponents,
              incrementUnsupported: (): void => {
                unsupportedComponents++;
              },
            });
            continue;
          }
          const prepared: ReturnType<typeof observeRecoveryAtlasChart> = observeRecoveryAtlasChart(
            {
              input,
              name,
              positions,
              triangles,
              vertexIds,
              slots,
              component,
              interval,
              beforeMm,
              afterMm,
              pending,
              inventory,
              outcomes,
            },
          );
          if (prepared.success) continue;
          chartFindings = prepared.errors;
          for (const finding of chartFindings)
            mark(
              `chart-correspondence-or-fit: ${finding.reason}`,
              "invalid-input",
            );
        } catch (error: unknown) {
          const refusal: IAutoMovieRecoveryRefusal = readRecoveryRefusal(error);
          mark(`chart-correspondence-or-fit: ${refusal.reason}`, refusal.code);
        }
      if (reason) {
        unsupportedComponents++;
        outcomes.push({
          component: component.id,
          sourceFaces: component.faces,
          chart: null,
          codes: [...codes],
          reason,
          reasons: [...new Set(reasons)],
          ...(chartFindings === undefined ? {} : { findings: chartFindings }),
          creaseWitnessFaces: [...new Set(creaseFaces)],
        });
      }
    }
    const planeOwnership: IObserveRecoveryAtlasPlaneOwnershipItem[] = [];
    function plane(
      face: number,
      coordinateMm: number,
      localOccurrence: string,
    ): void {
      const identity: string = `${face}:${coordinateMm}`;
      if (!planeOwners.has(identity)) planeOwners.set(identity, interval);
      planeOwnership.push({
        identity,
        ownerInterval: planeOwners.get(identity)!,
        localOccurrence,
      });
    }
    for (const cell of observed.cells)
      if (cell.stratum.kind === "plane") {
        plane(cell.face, cell.stratum.coordinateMm, `cell:${cell.id}`);
        if (cell.dimension === 2) flatFaces.add(cell.face);
      }
    for (const occurrence of observed.occurrences)
      if (occurrence.side !== "physical")
        plane(
          occurrence.face,
          occurrence.side === "before" ? beforeMm : afterMm,
          `halfedge:${occurrence.id}`,
        );
    privateLedger.push({
      interval,
      beforeMm,
      afterMm,
      candidates,
      cells: observed.cells,
      nodes: observed.nodes,
      occurrences: observed.occurrences,
      aliases: observed.aliases,
      components: observed.components,
      contacts: observed.contacts,
      issues: observed.issues,
      planeOwnership,
      outcomes,
    });
    observe?.({
      phase: "event-chart-observation",
      interval,
      visitedIntervals,
      visitedComponents,
      charts: charts.length,
      patches: patches.length,
      unsupportedComponents,
    });
  }
  return noteRecoverySettings(
    publishRecoveryAtlasObservation({
      input,
      pending,
      boundaryOwner,
      fittedCharts,
      controls,
      patches,
      charts,
      privateLedger,
      representedFaces,
      encounteredFaces,
      failedSelectedComponents,
      sourceNormals,
      inventory,
      order,
      selection,
      visitedIntervalIds,
      visitedIntervals,
      visitedComponents,
      incrementUnsupported: (): void => {
        unsupportedComponents++;
      },
      unsupportedCount: (): number => unsupportedComponents,
      observe,
    }),
    found,
  );
}

interface IObserveRecoveryAtlasInventoryItem {
  chart: string;
  component: string;
  vertices: number;
  triangles: number;
  boundaryObservations: number;
  feature: boolean;
}

interface IObserveRecoveryAtlasPlaneOwnershipItem {
  identity: string;
  ownerInterval: number;
  localOccurrence: string;
}
