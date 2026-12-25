import type {
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** List every play of a picture with its linear weight, from the bottom to the top. A gap has none. */
export function weighLayers<View>(
  picture: IAutoMovieProductionReader.IFrame<View>["picture"],
): readonly Pick<IAutoMovieFilmStack.IShare<View>, "layer" | "weight">[] {
  switch (picture.type) {
    case "gap":
      return [];
    case "play":
      return [{ layer: picture, weight: 1 }];
    case "blend":
      return [
        { layer: picture.outgoing, weight: picture.weights[0] },
        { layer: picture.incoming, weight: picture.weights[1] },
      ];
    case "stack":
      return picture.layers;
  }
}
