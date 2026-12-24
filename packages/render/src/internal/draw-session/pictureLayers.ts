import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
} from "@automovie/interface";

/** List every play of a picture in the order of the edit. A gap has none. */
export function pictureLayers<View>(
  picture: IAutoMovieProductionReader.IFrame<View>["picture"],
): readonly IAutoMovieFilmLayer<View>[] {
  switch (picture.type) {
    case "gap":
      return [];
    case "play":
      return [picture];
    case "blend":
      return [picture.outgoing, picture.incoming];
    case "stack":
      return picture.layers.map(
        ({ layer }: IAutoMovieFilmStack.IShare<View>) => layer,
      );
  }
}
