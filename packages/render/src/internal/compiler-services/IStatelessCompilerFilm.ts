import type {
  IAutoMovieCompilerFilm,
  IAutoMovieProductionReader,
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
  [Read in "schedule" | "events"]: (
    production: IAutoMovieProductionReader,
  ) => ReturnType<IAutoMovieCompilerFilm[Read]>;
};
