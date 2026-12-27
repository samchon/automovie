import type { IAutoMovieRenderDrawnSource } from "../../film/IAutoMovieRenderDrawnSource";
import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";
import { readSceneDeliveryCrop } from "../camera-inspection/readSceneDeliveryCrop";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { ISurfaceFrames } from "../surface-detail/ISurfaceFrames";
import { prepareFilmSurfaces } from "../surface-detail/prepareFilmSurfaces";
import { mountSoftPropSource } from "./mountSoftPropSource";

/** Draw surfaces at the levels that the camera of the edit asks for. */
export function mountSurfaceSource(
  { scene, camera, height, production, playAt }: IAutoMovieRenderDrawnSource.IStage,
  id: string,
  surfaces: IAutoMovieRenderSurfaces,
): IAutoMovieRenderDrawnSource.IMounted {
  if (production === undefined) {
    setDrawFault(scene, {
      code: "surface-undrawn",
      about: id,
      message: `The surfaces "${id}" of the film are not drawn, because it supplies no playback, whose camera chooses their levels.`,
    });
    return { update: (): void => {}, dispose: (): void => {} };
  }
  const read: ReturnType<typeof prepareFilmSurfaces> = prepareFilmSurfaces(
    {
      production,
      surfaces,
      crop: readSceneDeliveryCrop(camera),
      height,
    },
    playAt,
  );
  let told: readonly IDrawFault[] = [];
  return mountSoftPropSource({ scene }, ({ seconds, shot }) => {
    const { frames, faults }: ISurfaceFrames = read(seconds, shot);
    for (const { code, about } of told) clearDrawFaults(scene, code, about);
    for (const fault of faults) setDrawFault(scene, fault);
    told = faults;
    return frames;
  });
}
