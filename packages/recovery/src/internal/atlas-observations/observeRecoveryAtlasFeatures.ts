import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryAtlasObservationFeatures,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryChartInventory,
  IAutoMovieRecoveryFeatureChartPreparation,
  IAutoMovieRecoveryPendingChartObservation,
  IAutoMovieRecoverySourceComponent,
  IAutoMovieRecoverySourceCrease,
} from "../contracts";

import {
  prepareRecoveryFeatureChart,
} from "../chart-topology/prepareRecoveryFeatureChart";

/**
 * Register crease-prepared chart pieces against an observed component.
 * Inventory-only mode records candidate counts and leaves fitting pending.
 * Otherwise append each supported piece to the pending chart batch. Preserve
 * the source faces and reasons for unsupported pieces.
 */
export function observeRecoveryAtlasFeatures(
  context: IAutoMovieRecoveryAtlasObservationFeatures.IContext,
): void {
  const {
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
    incrementUnsupported,
  }: {
    input: IAutoMovieRecoveryAtlasObservationInput;
    name: string;
    positions: Readonly<AutoMovieVector3Tuple>[];
    triangles: [number, number, number][];
    vertexIds: string[];
    slots: Map<string, number>;
    component: IAutoMovieRecoverySourceComponent;
    interval: number;
    beforeMm: number;
    afterMm: number;
    pending: IAutoMovieRecoveryPendingChartObservation[];
    inventory: IAutoMovieRecoveryChartInventory[];
    outcomes: object[];
    triangleSourceFaces: number[];
    featureEdges: IAutoMovieRecoverySourceCrease[];
    failedSelectedComponents: Set<string>;
    incrementUnsupported: () => void;
  } = context;
  const prepared: IAutoMovieRecoveryFeatureChartPreparation.IResult =
    prepareRecoveryFeatureChart({
      name,
      verticesMm: positions,
      triangles,
      physicalKeys: vertexIds,
      occurrenceKeys: vertexIds.map(
        (key: string): string => `${name}.occurrence.${key}`,
      ),
      triangleSourceFaces,
      featureEdges: featureEdges.map(
        (
          edge: (typeof featureEdges)[number],
        ): IAutoMovieRecoveryFeatureChartPreparation.IInput["featureEdges"][number] => ({
          a: slots.get(edge.from)!,
          b: slots.get(edge.to)!,
          sourceEdge: edge.sourceEdge,
          sourceFaces: edge.sourceFaces,
          angleDegrees: edge.angleDegrees,
        }),
      ),
      cornerDegrees: input.cornerDegrees,
      maxCharts: input.inventoryOnly
        ? Number.MAX_SAFE_INTEGER
        : input.maxCharts - pending.length,
    });
  for (const failed of prepared.unsupported)
    outcomes.push({
      component: component.id,
      chart: null,
      proposedChart: failed.chart,
      sourceFaces: failed.sourceFaces,
      code: failed.code,
      reason: `feature-preparation: ${failed.reason}`,
    });
  if (input.inventoryOnly) {
    for (const chart of prepared.charts)
      inventory.push({
        chart: chart.name,
        component: name,
        vertices: chart.verticesMm.length,
        triangles: chart.triangles.length,
        boundaryObservations: chart.sides.reduce(
          (sum: number, side: number[]): number => sum + side.length,
          0,
        ),
        feature: true,
      });
    outcomes.push({
      component: component.id,
      chart: null,
      sourceFaces: component.faces,
      reason: "inventory-only-feature-candidates-not-fitted",
      candidateCharts: prepared.charts.length,
      unsupportedFeatureCharts: prepared.unsupported.length,
    });
    return;
  }
  for (const chart of prepared.charts)
    pending.push({
      chart,
      interval,
      beforeMm,
      afterMm,
      component: component.id,
      sourceFaces: chart.sourceFaces,
      sourceChart: "feature-cut-four-arc-collar",
      diskConstruction: {
        featureEdges: featureEdges.length,
        featureArcs: prepared.featureArcs,
        featureMidpointDisplacementUpperMm:
          prepared.observationDisplacementUpperMm,
        residualReference:
          "current-private-PL-correspondences; not original-source closest distance",
        originalSourceContinuousDistanceBoundMm: null,
        diagnostics: prepared.diagnostics,
      },
      outcomes,
    });
  if (prepared.unsupported.length || !prepared.charts.length) {
    incrementUnsupported();
    failedSelectedComponents.add(`${interval}:${component.id}`);
  }
  return;
}
