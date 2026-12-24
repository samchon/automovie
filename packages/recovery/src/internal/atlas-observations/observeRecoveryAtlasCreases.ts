import type {
  AutoMovieRecoveryRefusalCode,
  IAutoMovieRecoveryAtlasObservationCreases,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoverySourceComponent,
} from "@automovie/interface";

import { measureRecoveryTurnDegrees } from "../mesh-measurement/measureRecoveryTurnDegrees";

/**
 * Measure original source-edge dihedrals for one admitted observed
 * component.
 */
export function observeRecoveryAtlasCreases(
  context: IAutoMovieRecoveryAtlasObservationCreases.IContext,
): IAutoMovieRecoveryAtlasObservationCreases.IResult {
  const {
    input,
    observed,
    component,
    sourceNormals,
    byRaw,
    mark,
    reason,
  }: {
    input: IAutoMovieRecoveryAtlasObservationInput;
    observed: IAutoMovieRecoveryEventRegion.IResult;
    component: IAutoMovieRecoverySourceComponent;
    sourceNormals: number[][];
    byRaw: Map<string, string>;
    mark: (value: string, code: AutoMovieRecoveryRefusalCode) => void;
    reason: string | null;
  } = context;
  const creaseFaces: number[] = [];
  const featureEdges: IRecoveryAtlasObservationCreasesFeatureEdge[] = [];
  if (!reason) {
    const byEdge: Map<string, (typeof observed.occurrences)[number]> =
      new Map();
    for (const occurrence of observed.occurrences)
      if (occurrence.component === component.id) {
        const previous: typeof occurrence | undefined = byEdge.get(
          occurrence.edge,
        );
        if (!previous) {
          byEdge.set(occurrence.edge, occurrence);
          continue;
        }
        const a: number[] = sourceNormals[previous.face]!,
          b: number[] = sourceNormals[occurrence.face]!,
          sign: number =
            observed.cells[previous.cell]!.orientationFlip ===
            observed.cells[occurrence.cell]!.orientationFlip
              ? 1
              : -1;
        const angleDegrees: number | null = measureRecoveryTurnDegrees(
          a.map((x: number): number => sign * x),
          b,
        );
        if (angleDegrees === null) {
          mark("source-crease-test-arithmetic-is-unresolved", "collapsed");
          continue;
        }
        if (angleDegrees >= input.cornerDegrees) {
          creaseFaces.push(previous.face, occurrence.face);
          featureEdges.push({
            from: byRaw.get(occurrence.from)!,
            to: byRaw.get(occurrence.to)!,
            sourceEdge: occurrence.edge,
            sourceFaces: [previous.face, occurrence.face],
            angleDegrees,
          });
        }
      }
  }

  return { creaseFaces, featureEdges };
}

interface IRecoveryAtlasObservationCreasesFeatureEdge {
  from: string;
  to: string;
  sourceEdge: string;
  sourceFaces: [number, number];
  angleDegrees: number;
}
