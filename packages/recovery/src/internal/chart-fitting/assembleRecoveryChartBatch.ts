import type {
  IAutoMovieRecoveryChartBatch,
  IAutoMovieRecoveryChartBoundaryChordsRefinement,
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartSurface,
} from "@automovie/interface";

import {
  reconcileRecoveryChartBoundaryNetwork,
} from "../chart-boundaries/reconcileRecoveryChartBoundaryNetwork";
import {
  refineRecoveryChartBoundaryChords,
} from "../chart-boundaries/refineRecoveryChartBoundaryChords";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { fitRecoveryChartSurface } from "./fitRecoveryChartSurface";

/**
 * Fit a selected private chart batch after one common boundary-network pass.
 * All chart families enter the same network before any coefficient solve, so
 * observed quarter cuts and maximal physical arcs can be reconciled across
 * selected slabs. Chart names retain the caller's private ownership metadata. A
 * failed global network falls back to explicitly unqualified independent
 * networks, preserving finite siblings without claiming shared-bank continuity.
 * Failed maps and fits remain local results and never supply a source mesh.
 */
export function* assembleRecoveryChartBatch(
  input: IAutoMovieRecoveryChartBatch.IInput,
): Generator<IAutoMovieRecoveryChartBatch.IResult, void, void> {
  let network: IAutoMovieRecoveryChartBoundaryNetwork.IResult,
    sharedBoundaryQualified: boolean = true;
  try {
    network = reconcileRecoveryChartBoundaryNetwork({ charts: input.charts, owner: input.owner });
  } catch (failure: unknown) {
    sharedBoundaryQualified = false;
    network = {
      charts: [],
      maximumPointChangeMm: 0,
      diagnostics: [
        `Selected-domain common network failed; independent finite siblings remain without shared-bank qualification: ${failure instanceof Error ? failure.message : String(failure)}`,
      ],
    };
    for (const prepared of input.charts)
      try {
        const independent: IAutoMovieRecoveryChartBoundaryNetwork.IResult = reconcileRecoveryChartBoundaryNetwork(
          {
            charts: [prepared],
            owner: input.owner,
          },
        );
        network.charts.push(...independent.charts);
        network.maximumPointChangeMm = Math.max(
          network.maximumPointChangeMm,
          independent.maximumPointChangeMm,
        );
        network.diagnostics.push(...independent.diagnostics);
      } catch (error: unknown) {
        yield {
          success: false,
          value: {
            type: "boundary-network-refused",
            name: prepared.name,
            chart: null,
            fit: null,
            sharedBoundaryQualified: false,
            networkMaximumPointChangeMm: null,
            diagnostics: network.diagnostics,
          },
          errors: [
            recoveryFinding(
              prepared.name,
              "boundary-network-refused",
              `boundary-network: ${error instanceof Error ? error.message : String(error)}`,
            ),
          ],
        };
      }
  }
  for (const chart of network.charts)
    try {
      const refined: IAutoMovieRecoveryChartBoundaryChordsRefinement.IResult =
        refineRecoveryChartBoundaryChords({
          verticesMm: chart.verticesMm,
          triangles: chart.triangles,
          vertexKeys: chart.physicalKeys,
          sides: chart.sides,
        });
      const fit: IAutoMovieRecoveryChartSurface.IFitResult = fitRecoveryChartSurface(
        {
          ...input.fit,
          name: chart.name,
          verticesMm: refined.verticesMm,
          triangles: refined.triangles,
          sides: chart.sides,
          boundaries: chart.boundaries,
        },
      );
      yield {
        success: true,
        value: {
          type: "fitted",
          name: chart.name,
          chart: {
            ...chart,
            verticesMm: refined.verticesMm,
            triangles: refined.triangles,
            physicalKeys: refined.vertexKeys,
          },
          fit,
          sharedBoundaryQualified,
          networkMaximumPointChangeMm: network.maximumPointChangeMm,
          diagnostics: network.diagnostics,
        },
      };
    } catch (failure: unknown) {
      yield {
        success: false,
        value: {
          type: "chart-fit-refused",
          name: chart.name,
          chart,
          fit: null,
          sharedBoundaryQualified,
          networkMaximumPointChangeMm: network.maximumPointChangeMm,
          diagnostics: network.diagnostics,
        },
        errors: [
          recoveryFinding(
            chart.name,
            "chart-fit-refused",
            `chart-map-or-fit: ${failure instanceof Error ? failure.message : String(failure)}`,
          ),
        ],
      };
    }
}
