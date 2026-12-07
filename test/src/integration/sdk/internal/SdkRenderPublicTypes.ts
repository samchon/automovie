import type {
  AutoMovieRenderDrawFilm,
  AutoMovieRenderDrawSession,
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  AutoMovieRenderTransitionDisplays,
} from "@automovie/render";

/** Check the merged class types through the packed Render entry point. */
export type SdkRenderPublicTypes = readonly [
  AutoMovieRenderDrawFilm.IRenderer,
  AutoMovieRenderDrawFilm.IProps,
  AutoMovieRenderDrawSession.IOpenProps,
  AutoMovieRenderFilmIndirectStage.IDrawProps,
  AutoMovieRenderFilmResponseStage.IDrawProps,
  AutoMovieRenderFilmResponseStage.IAccumulationSample,
  AutoMovieRenderTransitionDisplays.IHeldLayer,
];
