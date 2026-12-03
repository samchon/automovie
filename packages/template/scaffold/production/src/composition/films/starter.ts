import {
  AutoMovieRenderFilm,
  type IAutoMovieRenderFilm,
} from "@automovie/render";

export const starter: IAutoMovieRenderFilm = AutoMovieRenderFilm.empty({
  durationSeconds: 15,
  fps: 30,
});
