import type {
  IAutoMovieRenderSpec,
  IAutoMovieVideoSoundTrack,
} from "@automovie/interface";

/** One FFmpeg run that encodes drawn frames. */
export interface IVideoArguments {
  /** The output raster, rate and format. */
  spec: IAutoMovieRenderSpec;

  /** Where the frames come from: numbered PNG files, or RGBA on `pipe:0`. */
  frames: { type: "files"; pattern: string } | { type: "pipe" };

  /** The film's exact length and sound; absent for a part without either. */
  film?: {
    /** Frames the film holds. */
    frameCount: number;

    /** The complete sound tracks, in the order of the file. */
    audio: readonly IAutoMovieVideoSoundTrack[];
  };

  /** The file FFmpeg writes. */
  outputPath: string;
}
