import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";

import type { AutoMovieRenderSurface } from "../../film/AutoMovieRenderSurface";
import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";
import { captureSurfaceLayers } from "./captureSurfaceLayers";

/** Read surfaces by the second and keep what the last reading lacked. */
export function prepareSurfaceReader(
  layers: readonly AutoMovieRenderSurface.ILayer[],
): AutoMovieRenderSurface.IReader {
  const lasting: string[] = [];
  const read: IAutoMovieRenderSurfaces.IRead = captureSurfaceLayers(
    layers,
    ({ message }): void => void lasting.push(message),
  );
  const told: { faults: readonly string[] } = { faults: lasting };
  const reader: AutoMovieRenderSurface.IReader = Object.assign(
    (t: number): readonly IAutoMovieRenderSoftPropFrame[] => {
      const faults: string[] = [...lasting];
      const frames: readonly IAutoMovieRenderSoftPropFrame[] = read(
        t,
        ({ message }): void => void faults.push(message),
      );
      Object.assign(reader, { faults });
      return frames;
    },
    told,
  );
  return reader;
}
