import type {
  IAutoMovieRecoveryAtlasObservationCreases,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoverySourceHalfedge,
} from "../contracts";

import { measureRecoveryTurnDegrees } from "../mesh-measurement/measureRecoveryTurnDegrees";

/** Prepare one slab's source-edge dihedrals in original occurrence order. */
export function observeRecoveryAtlasCreases(
  observed: IAutoMovieRecoveryEventRegion.IResult,
): (context: IComponentContext) => IAutoMovieRecoveryAtlasObservationCreases.IResult {
  let groups: IAutoMovieRecoverySourceHalfedge[][] | undefined;
  function occurrences(id: number): readonly IAutoMovieRecoverySourceHalfedge[] {
    if (observed.components.length === 1) return observed.occurrences;
    if (groups === undefined) {
      groups = observed.components.map((): IAutoMovieRecoverySourceHalfedge[] => []);
      for (const item of observed.occurrences) groups[item.component]!.push(item);
    }
    return groups[id]!;
  }
  return ({
    input,
    component,
    sourceNormals,
    byRaw,
    mark,
    reason,
  }: IComponentContext): IAutoMovieRecoveryAtlasObservationCreases.IResult => {
    const creaseFaces: number[] = [];
    const featureEdges: IRecoveryAtlasObservationCreasesFeatureEdge[] = [];
    if (!reason) {
      const byEdge: Map<string, IAutoMovieRecoverySourceHalfedge> = new Map();
      for (const occurrence of occurrences(component.id)) {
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
  };
}

type IComponentContext = Omit<IAutoMovieRecoveryAtlasObservationCreases.IContext, "observed">;

interface IRecoveryAtlasObservationCreasesFeatureEdge {
  from: string;
  to: string;
  sourceEdge: string;
  sourceFaces: [number, number];
  angleDegrees: number;
}
