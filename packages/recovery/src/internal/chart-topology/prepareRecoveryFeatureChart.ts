import type {
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartPreparation,
  IAutoMovieRecoveryMultiBoundaryChart,
} from "@automovie/interface";

import { RecoveryRefusal } from "../operation-results/RecoveryRefusal";
import { readRecoveryRefusal } from "../operation-results/readRecoveryRefusal";
import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { analyzeRecoveryMultiBoundaryChart } from "./analyzeRecoveryMultiBoundaryChart";
import { createRecoveryFeatureChartCuts } from "./createRecoveryFeatureChartCuts";
import { prepareRecoveryDiskChart } from "./prepareRecoveryDiskChart";

/**
 * Prepare private four-sided charts from the declared feature-cut source.
 *
 * The charts are privately cut feature banks for one shared four-arc boundary
 * network, and every one stays an observation chart. Unique occurrence keys
 * guide the auxiliary cuts; repeated physical keys keep their source identity
 * without welding private fans. Original face and physical key ancestry stay in
 * millimetres.
 *
 * @param input The feature-cut source, its name and the remaining chart budget.
 * @returns The prepared charts, with unqualified components, failed
 *   topology or disk admissions and an exhausted chart budget as explicit
 *   unsupported records.
 */
export function prepareRecoveryFeatureChart(
  given: IAutoMovieRecoveryFeatureChartPreparation.IInput,
): IAutoMovieRecoveryFeatureChartPreparation.IResult {
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const input: IAutoMovieRecoveryFeatureChartPreparation.IInput =
    settleRecoverySettings(given, "$input", ["cornerDegrees"], found);
  const cut: IAutoMovieRecoveryFeatureChartCuts.IResult = createRecoveryFeatureChartCuts(
    input,
  ),
    charts: IAutoMovieRecoveryFeatureChartPreparation.IResult["charts"] = [],
    unsupported: IAutoMovieRecoveryFeatureChartPreparation.IResult["unsupported"] =
      [];
  for (let i: number = 0; i < cut.charts.length; i++) {
    const chart: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"][number] =
        cut.charts[i]!,
      name: string = `${input.name}.feature.${i}`;
    try {
      if (charts.length >= input.maxCharts)
        throw new RecoveryRefusal(
          "limit",
          "feature-chart-work-prefix-exhausted",
        );
      const physical: Map<string, string> = new Map(
        chart.occurrenceKeys.map(
          (key: string, id: number): [string, string] => [
            key,
            chart.physicalKeys[id]!,
          ],
        ),
      );
      const opened: IAutoMovieRecoveryMultiBoundaryChart.IResult =
        analyzeRecoveryMultiBoundaryChart({
          verticesMm: chart.verticesMm,
          triangles: chart.triangles,
          vertexKeys: chart.occurrenceKeys,
          cycles: chart.cycles,
        });
      const disk: IAutoMovieRecoveryDiskChart.IResult = prepareRecoveryDiskChart(
        {
          verticesMm: opened.verticesMm,
          triangles: opened.triangles,
          vertexKeys: opened.vertexKeys.map(
            (key: string): string => physical.get(key)!,
          ),
          boundaryCycle: opened.boundaryCycle,
          cornerDegrees: input.cornerDegrees,
        },
      );
      charts.push({
        name,
        verticesMm: disk.verticesMm,
        triangles: disk.triangles,
        physicalKeys: disk.vertexKeys,
        sides: disk.sides,
        insertions: disk.insertedBoundaryVertices,
        sourceFaces: [...new Set(chart.triangleSourceFaces)],
      });
    } catch (failure: unknown) {
      unsupported.push({
        chart: name,
        sourceFaces: [...new Set(chart.triangleSourceFaces)],
        ...readRecoveryRefusal(failure),
      });
    }
  }
  return noteRecoverySettings({
    charts,
    unsupported,
    featureArcs: cut.seams.length,
    observationDisplacementUpperMm: cut.observationDisplacementUpperMm,
    diagnostics: [
      ...cut.diagnostics,
      "Feature arc count refers to the validated pre-quarter cut charts; original bank ordinal paths are not final boundary-network witnesses.",
    ],
  }, found);
}
