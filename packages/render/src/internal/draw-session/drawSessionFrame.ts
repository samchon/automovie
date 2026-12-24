import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawnPass,
  IAutoMovieInspectionPass,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawFrameOptions } from "../../draw/IAutoMovieRenderDrawFrameOptions";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import type { IDrawSession } from "./IDrawSession";
import { drawSessionCall } from "./drawSessionCall";

/**
 * Draw one delivered frame in every given pass through the subject's own
 * camera, at its raster, one draw call per pass in the order given, all sent
 * together: the page draws them in that order and reads each back while it
 * draws the next. With
 * `background` `transparent` the page draws over a transparent background and
 * returns straight alpha. When `diagnosticPass` is given, only that pass
 * collects diagnostics. The first pass alone answers the options' picks and
 * tracked points, because every pass places the same scene; the passes that
 * bind keypoints to skins alone draw and answer the landmarks.
 */
export async function drawSessionFrame(
  session: IDrawSession,
  seconds: number,
  passes: readonly string[],
  inspectionDiagnostics?: IAutoMovieDrawCall["inspectionDiagnostics"],
  background?: IAutoMovieDrawCall["background"],
  diagnosticPass?: string,
  options: IAutoMovieRenderDrawFrameOptions = {},
): Promise<IAutoMovieDrawnPass[]> {
  const plain: IAutoMovieInspectionRequest = parseInspectionRequest(
    (): undefined => undefined,
  );
  const offered: readonly IAutoMovieInspectionPass[] =
    session.subject.passes ?? describeRenderPasses();
  function binds(pass: string): boolean {
    return offered.some(
      (entry: IAutoMovieInspectionPass): boolean =>
        entry.id === pass && entry.binds === true,
    );
  }
  return Promise.all(
    passes.map(
      async (
        pass: string,
        slot: number,
      ): Promise<IAutoMovieDrawnPass> => {
        const { picture, result } = await drawSessionCall(
          session,
          {
            seconds,
            view: "film",
            request: {
              ...plain,
              shade: pass,
              settings: { ...plain.settings, ...options.settings },
              ...(options.pick === undefined || slot !== 0
                ? {}
                : { pick: [...options.pick] }),
            },
            ...(options.track === undefined || slot !== 0
              ? {}
              : { track: options.track }),
            ...(options.landmarks === undefined || !binds(pass)
              ? {}
              : { landmarks: options.landmarks }),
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
        return {
          pass,
          picture,
          ...(result.diagnostics === undefined
            ? {}
            : { diagnostics: result.diagnostics }),
          ...(result.semanticMask === undefined
            ? {}
            : { semanticMask: result.semanticMask }),
          ...(result.landmarkSet === undefined
            ? {}
            : { landmarkSet: result.landmarkSet }),
          ...(result.undrawn === undefined ? {} : { undrawn: result.undrawn }),
          ...(result.filmCameras === undefined
            ? {}
            : { filmCameras: result.filmCameras }),
          ...(result.picks === undefined ? {} : { picks: result.picks }),
          ...(result.tracked === undefined ? {} : { tracked: result.tracked }),
          ...(result.landmarks === undefined
            ? {}
            : { landmarks: result.landmarks }),
          ...(result.mouths === undefined ? {} : { mouths: result.mouths }),
        };
      },
    ),
  );
}
