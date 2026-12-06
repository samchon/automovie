import type { IAutoMovieFilmTimeline } from "@automovie/interface";

/**
 * One cue of a compiled timeline's caption track.
 */
export type IFilmCaptionCue = IAutoMovieFilmTimeline["tracks"]["captions"][number];
