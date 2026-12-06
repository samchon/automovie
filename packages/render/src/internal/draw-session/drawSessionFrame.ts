import type {
  AutoMovieInspectionShade,
  IAutoMovieDrawCall,
  IAutoMovieDrawnPass,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { drawSessionCall } from "./drawSessionCall";
import type { IDrawSession } from "./IDrawSession";

/**
 * Draw one delivered frame in every given pass through the subject's own
 * camera, at its raster, one draw call per pass in the order given. With
 * `background` `transparent` the page draws over a transparent background and
 * returns straight alpha. When `diagnosticPass` is given, only that pass
 * collects diagnostics.
 */
export async function drawSessionFrame(
  session: IDrawSession,
  seconds: number,
  passes: readonly AutoMovieInspectionShade[],
  inspectionDiagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
  background?: IAutoMovieDrawCall["background"],
  diagnosticPass?: AutoMovieInspectionShade,
): Promise<IAutoMovieDrawnPass[]> {
  const plain: IAutoMovieInspectionRequest = parseInspectionRequest(
    (): undefined => undefined,
  );
  const pictures: IAutoMovieDrawnPass[] = [];
  for (const pass of passes) {
    const { picture, result } = await drawSessionCall(
      session,
      {
        seconds,
        view: "film",
        request: { ...plain, shade: pass },
        width: session.subject.width,
        height: session.subject.height,
        frame: [seconds],
        scale: 1,
        ...(inspectionDiagnostics === undefined
          ? {}
          : { inspectionDiagnostics }),
        ...(diagnosticPass !== undefined && diagnosticPass !== pass
          ? { omitInspectionDiagnostics: true as const }
          : {}),
        ...(background === undefined ? {} : { background }),
      },
      `Frame at ${seconds} s in pass ${pass}`,
    );
    pictures.push({
      pass,
      picture,
      ...(result.diagnostics === undefined
        ? {}
        : { diagnostics: result.diagnostics }),
      ...(result.semanticMask === undefined
        ? {}
        : { semanticMask: result.semanticMask }),
      ...(result.mouths === undefined ? {} : { mouths: result.mouths }),
    });
  }
  return pictures;
}
