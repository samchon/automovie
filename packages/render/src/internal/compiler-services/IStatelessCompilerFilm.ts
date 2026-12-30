import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieDeliveryCrop,
  IAutoMovieFilmView,
  IAutoMoviePoseKeypointActor,
  IAutoMovieProductionReader,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Pure stateless film operations that never read or mutate compiler declarations.
 * A production that is already read answers for its schedule and events itself.
 */
export type IStatelessCompilerFilm = Pick<
  IAutoMovieCompilerFilm,
  | "clock"
  | "crop"
  | "pinhole"
  | "keypoints"
  | "occlusion"
  | "boundary"
  | "playback"
  | "audioStarts"
  | "lighting"
  | "buildup"
  | "attention"
  | "sound"
> & {
  readonly screenClock: (
    production: Pick<IAutoMovieProductionReader, "layerClock">,
    entryId: string,
    source: number,
  ) => number | null | undefined;
  readonly viewKeypoints: (
    view: Pick<IAutoMovieFilmView, "camera" | "projection" | "staged">,
    window?: IAutoMovieDeliveryCrop,
    preparedCrop?: ReturnType<IAutoMovieCompilerFilm["crop"]>,
  ) => IAutoMovieResult<
    IAutoMoviePoseKeypointActor[],
    IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>,
    null
  >;
} & {
  [Read in "schedule" | "events"]: (
    production: IAutoMovieProductionReader,
  ) => ReturnType<IAutoMovieCompilerFilm[Read]>;
};
