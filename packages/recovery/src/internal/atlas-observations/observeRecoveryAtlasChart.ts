import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryAtlasObservationChart,
  IAutoMovieRecoveryChartBoundaryChordsRefinement,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMultiBoundaryChart,
  IAutoMovieRecoverySourceComponent,
} from "../contracts";

import {
  refineRecoveryChartBoundaryChords,
} from "../chart-boundaries/refineRecoveryChartBoundaryChords";
import {
  analyzeRecoveryMultiBoundaryChart,
} from "../chart-topology/analyzeRecoveryMultiBoundaryChart";
import { prepareRecoveryDiskChart } from "../chart-topology/prepareRecoveryDiskChart";

/**
 * Prepare a piece of the surface for a later common boundary-network pass.
 *
 * Any orientable piece is opened along its own edges into one disk, whatever its handles
 * and borders, and the border of the disk is divided into four sides at its sharpest
 * corners.
 */
export function observeRecoveryAtlasChart(
  context: IAutoMovieRecoveryAtlasObservationChart.IContext,
): IAutoMovieResult<null, IAutoMovieRecoveryError.IAdmission> {
  const { input, name, slots, component, inventory, outcomes }: typeof context =
    context;
  const opened: IAutoMovieRecoveryMultiBoundaryChart.IResult =
    analyzeRecoveryMultiBoundaryChart({
      verticesMm: context.positions,
      triangles: context.triangles,
      vertexKeys: context.vertexIds,
      cycles: component.cycles.map(
        (cycle: IAutoMovieRecoverySourceComponent.ICycle): number[] =>
          cycle.nodes.map((id: string): number => slots.get(id)!),
      ),
    });
  const disk: IAutoMovieRecoveryDiskChart.IResult = prepareRecoveryDiskChart({
    verticesMm: opened.verticesMm,
    triangles: opened.triangles,
    vertexKeys: opened.vertexKeys,
    boundaryCycle: opened.boundaryCycle,
    cornerDegrees: input.cornerDegrees,
  });
  const refinement: ReturnType<typeof refineRecoveryChartBoundaryChords> =
    refineRecoveryChartBoundaryChords(disk);
  if (!refinement.success) return refinement;
  const refined: IAutoMovieRecoveryChartBoundaryChordsRefinement.IResult =
    refinement.value;
  if (input.inventoryOnly) {
    inventory.push({
      chart: name,
      component: name,
      vertices: refined.verticesMm.length,
      triangles: refined.triangles.length,
      boundaryObservations: disk.sides.reduce(
        (sum: number, side: number[]): number => sum + side.length,
        0,
      ),
      feature: false,
    });
    outcomes.push({
      component: component.id,
      chart: null,
      sourceFaces: component.faces,
      reason: "inventory-only-candidate-not-fitted",
    });
    return { success: true, value: null };
  }
  context.pending.push({
    chart: {
      name,
      verticesMm: refined.verticesMm,
      triangles: refined.triangles,
      physicalKeys: refined.vertexKeys,
      sides: disk.sides,
      insertions: disk.insertedBoundaryVertices,
    },
    interval: context.interval,
    beforeMm: context.beforeMm,
    afterMm: context.afterMm,
    component: component.id,
    sourceFaces: [...component.faces],
    sourceChart: "opened-four-sided-disk",
    diskConstruction: {
      cutEdges: opened.cutEdges,
      duplicatedFanVertices: opened.duplicatedFanVertices,
      insertedBoundaryVertices: disk.insertedBoundaryVertices.length,
      subdividedFixedSideChords: refined.subdividedChords,
      perimeterMm: disk.cornerRule.perimeterMm,
      anchorTurningDegrees: disk.cornerRule.anchorTurningDegrees,
      sourceAreaDifferenceMm2: opened.sourceAreaDifferenceMm2,
    },
    outcomes,
  });
  return { success: true, value: null };
}
