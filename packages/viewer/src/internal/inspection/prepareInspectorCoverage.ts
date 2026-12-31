import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import { AutoMovieRenderInspectionMarks } from "@automovie/render";

/**
 * Read the coverage and findings one packet records for a path.
 *
 * One packet is reduced once, whatever paths are read against it in turn.
 */
export function prepareInspectorCoverage(): (
  packet: IAutoMovieInspectionDiagnostics,
  path: string,
) => AutoMovieRenderInspectionMarks.ISelectedDiagnostics {
  let reduced:
    | {
        packet: IAutoMovieInspectionDiagnostics;
        observations: ReturnType<
          typeof AutoMovieRenderInspectionMarks.reduceEpisodes
        >;
      }
    | undefined;
  return (packet, path) => {
    if (reduced?.packet !== packet)
      reduced = {
        packet,
        observations: AutoMovieRenderInspectionMarks.reduceEpisodes([packet]),
      };
    return AutoMovieRenderInspectionMarks.selectDiagnostics({
      observations: reduced.observations,
      paths: [path],
    });
  };
}
