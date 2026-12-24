import type {
  IAutoMovieGarmentLayer,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

import type { AutoMovieRenderGarment } from "../../film/AutoMovieRenderGarment";
import type { IClothFrames } from "./IClothFrames";
import { garmentCapture } from "./garmentCapture";

/** Read garments by the second and keep what the last reading lacked. */
export function prepareGarmentReader(
  layers: readonly IAutoMovieGarmentLayer[],
): AutoMovieRenderGarment.IReader {
  const read: ReturnType<typeof garmentCapture> = garmentCapture(layers);
  const told: { faults: readonly string[] } = { faults: [] };
  const reader: AutoMovieRenderGarment.IReader = Object.assign(
    (t: number): readonly IAutoMovieRenderSoftPropFrame[] => {
      const { frames, faults }: IClothFrames = read(t);
      Object.assign(reader, {
        faults: faults.map(({ message }): string => message),
      });
      return frames;
    },
    told,
  );
  return reader;
}
