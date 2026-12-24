import type * as THREE from "three";

import type { IFlowFrame } from "../optical-flow/IFlowFrame";
import { readFlowFrame } from "../optical-flow/readFlowFrame";
import type { IDrawFlow } from "./IDrawFlow";
import type { ILoaded } from "./ILoaded";
import { readFilmPlacement } from "./readFilmPlacement";

/**
 * Read what each pixel of the film camera's raster shows at `seconds` for
 * forward flow, beside `kept`, the second the flow starts from.
 *
 * Surface graphics are left out, as the depth pass leaves them out.
 */
export async function readDrawFlowFrame(
  loaded: ILoaded,
  flow: IDrawFlow,
  seconds: number,
  width: number,
  height: number,
  kept?: IFlowFrame,
): Promise<IFlowFrame> {
  return readFilmPlacement(
    loaded,
    seconds,
    width,
    height,
    (camera: THREE.Camera, shot: string | null): IFlowFrame =>
      readFlowFrame({
        state: flow.state,
        renderer: loaded.renderer,
        scene: loaded.scene.scene,
        camera,
        width,
        height,
        shot,
        kept,
      }),
  );
}
