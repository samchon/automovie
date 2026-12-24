import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { createPlacedDeformation } from "../vertex-deformation/createPlacedDeformation";
import type { IInstancedTrackUniforms } from "./IInstancedTrackUniforms";
import { INSTANCED_TRACK_NORMAL } from "./INSTANCED_TRACK_NORMAL";
import { INSTANCED_TRACK_PARS } from "./INSTANCED_TRACK_PARS";
import { INSTANCED_TRACK_PATCH_KEY } from "./INSTANCED_TRACK_PATCH_KEY";
import { INSTANCED_TRACK_POSITION } from "./INSTANCED_TRACK_POSITION";
import { INSTANCED_TRACK_PREPARE } from "./INSTANCED_TRACK_PREPARE";

/**
 * The deformation that places each actor's rigid parts from its prepared track
 * on the GPU, with linear translation and shortest-arc nlerp rotation. The
 * mesh's bounds stay at the parts' rest places.
 */
export function createInstancedTrackDeformation(
  uniforms: IInstancedTrackUniforms,
): IPlacedDeformation {
  return createPlacedDeformation({
    key: INSTANCED_TRACK_PATCH_KEY,
    uniforms: { ...uniforms },
    declarations: INSTANCED_TRACK_PARS,
    prepare: INSTANCED_TRACK_PREPARE,
    normal: INSTANCED_TRACK_NORMAL,
    position: INSTANCED_TRACK_POSITION,
    bounded: false,
  });
}
