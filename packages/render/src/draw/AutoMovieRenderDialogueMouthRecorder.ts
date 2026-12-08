import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDialogueMouths,
  IAutoMovieDrawnMouth,
} from "@automovie/interface";

import type { IDialogueMouthRecord } from "../internal/dialogue-audio/IDialogueMouthRecord";
import { clearDialogueMouthRecord } from "../internal/dialogue-audio/clearDialogueMouthRecord";
import { createDialogueMouthRecord } from "../internal/dialogue-audio/createDialogueMouthRecord";
import { readDrawnDialogueMouths } from "../internal/dialogue-audio/readDrawnDialogueMouths";

/**
 * The dialogue mouths a draw page hands its subject, recording what each read
 * returned, so the page reports the mouth the subject was handed for the drawn
 * second.
 *
 * `mouths` samples the film's track with engine's
 * `AutoMovieEngineSound.sampleDialogueMouth` and returns a fresh value per
 * read. Each read replaces the actor's recorded value of the same form, so
 * after a placement that places other seconds and then the drawn one again, the
 * record holds the drawn second's values. The draw page clears the record
 * before placing a picture's second and reports it after.
 *
 * ```ts
 * const recorder = new AutoMovieRenderDialogueMouthRecorder(track);
 * subject.speak?.(recorder.mouths);
 * recorder.clear();
 * await subject.seek(seconds);
 * const mouths = recorder.drawn();
 * ```
 */
export class AutoMovieRenderDialogueMouthRecorder {
  /** The mouths handed to the subject, which record every read. */
  public readonly mouths: IAutoMovieDialogueMouths;

  /** The mouths and what the subject read since the last `clear`. */
  private readonly record_: IDialogueMouthRecord;

  /** Sample `track` for every read of `mouths`. */
  public constructor(track: IAutoMovieDialogueMouthTrack) {
    this.record_ = createDialogueMouthRecord(track);
    this.mouths = this.record_.mouths;
  }

  /** Forget every recorded read, before a picture's second is placed. */
  public clear(): void {
    clearDialogueMouthRecord(this.record_);
  }

  /** Copies of what the subject read since the last `clear`, one per actor. */
  public drawn(): IAutoMovieDrawnMouth[] {
    return readDrawnDialogueMouths(this.record_);
  }
}
