import type { IAutoMovieDialogueSpeakerBinding } from "@automovie/interface";

/** An actor that speaks a line, and the part of the line it speaks. */
export interface IBoundSpeaker {
  /** The binding that names the actor. */
  readonly binding: IAutoMovieDialogueSpeakerBinding;

  /** First film frame the actor speaks. */
  readonly startFrame: number;

  /** Exclusive last film frame the actor speaks. */
  readonly endFrame: number;
}
