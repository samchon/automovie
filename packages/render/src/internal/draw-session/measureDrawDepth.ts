import type {
  IAutoMovieDrawDepthCall,
  IAutoMovieDrawDepthResult,
} from "@automovie/interface";
import type * as THREE from "three";

import { drawFlowDepth } from "../optical-flow/drawFlowDepth";
import type { ILoaded } from "./ILoaded";
import { queueDrawSubmission } from "./queueDrawSubmission";
import { readDepthExtent } from "./readDepthExtent";
import { readFilmPlacement } from "./readFilmPlacement";

/**
 * Measure the visible depth of one film second on the loaded page, in turn
 * with its draw calls.
 *
 * It draws the depth pass itself into a float target and reads the extremes
 * back, so it covers exactly the surfaces of the picture it is measured for,
 * among them instances and surfaces only the GPU deforms.
 */
export function measureDrawDepth(
  loaded: ILoaded,
  call: IAutoMovieDrawDepthCall,
): Promise<IAutoMovieDrawDepthResult> {
  return queueDrawSubmission(
    loaded,
    async (): Promise<{ readonly parts: Promise<IAutoMovieDrawDepthResult> }> => {
      const { seconds, width, height }: IAutoMovieDrawDepthCall = call;
      const holder: NonNullable<ILoaded["depth"]> = (loaded.depth ??= {
        target: undefined,
      });
      const measured: IAutoMovieDrawDepthResult = await readFilmPlacement(
        loaded,
        seconds,
        width,
        height,
        (
          camera: THREE.Camera,
          shot: string | null,
        ): IAutoMovieDrawDepthResult => ({
          shot,
          extent: readDepthExtent(
            drawFlowDepth(
              holder,
              loaded.renderer,
              loaded.scene.scene,
              camera,
              width,
              height,
            ),
          ),
        }),
      );
      // The placement moved under the stock inspection packet.
      loaded.inspection.clear();
      return { parts: Promise.resolve(measured) };
    },
  );
}
