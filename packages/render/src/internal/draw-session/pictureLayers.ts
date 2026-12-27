import type {
  IAutoMovieFilmLayer,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import { weighLayers } from "./weighLayers";

/** List every play of a picture in the order of the edit. A gap has none. */
export function pictureLayers<View>(
  picture: IAutoMovieProductionReader.IFrame<View>["picture"],
): readonly IAutoMovieFilmLayer<View>[] {
  return weighLayers(picture).map(
    ({ layer }): IAutoMovieFilmLayer<View> => layer,
  );
}
