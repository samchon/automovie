import type {
  IAutoMovieDialogueMouths,
  IAutoMovieDrawnMouth,
} from "@automovie/interface";

/**
 * The dialogue mouths a draw page hands its subject, with what each read
 * returned since the last {@link clearDialogueMouthRecord}.
 *
 * {@link createDialogueMouthRecord} opens one over a film's track, and
 * {@link readDrawnDialogueMouths} copies what the subject read.
 */
export interface IDialogueMouthRecord {
  /** The mouths handed to the subject, which record every read. */
  readonly mouths: IAutoMovieDialogueMouths;

  /** What the subject read since the last clear, by actor in first-read order. */
  readonly read: Map<string, IAutoMovieDrawnMouth>;
}
