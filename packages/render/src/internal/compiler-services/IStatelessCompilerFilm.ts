import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/** Pure stateless film operations that never read or mutate compiler declarations. */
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
  | "inventory"
  | "attention"
  | "sound"
>;
