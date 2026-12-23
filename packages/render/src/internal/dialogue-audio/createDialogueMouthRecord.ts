import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import type { IDialogueMouthRecord } from "./IDialogueMouthRecord";

/**
 * Open the dialogue mouths a draw page hands its subject over `track`.
 *
 * Each read samples the track with engine's
 * `AutoMovieFilmSound.sampleDialogueMouth`, returns a fresh value and
 * replaces the actor's recorded value of the same form, so after a placement
 * that places other seconds and then the drawn one again, the record holds
 * the drawn second's values.
 */
export function createDialogueMouthRecord(
  track: IAutoMovieDialogueMouthTrack,
): IDialogueMouthRecord {
  const read: Map<string, IAutoMovieDrawnMouth> = new Map();
  function entry(actor: string): IAutoMovieDrawnMouth {
    const known: IAutoMovieDrawnMouth | undefined = read.get(actor);
    if (known !== undefined) return known;
    const created: IAutoMovieDrawnMouth = { actor };
    read.set(actor, created);
    return created;
  }
  return {
    read,
    mouths: {
      jaw: (actor: string, seconds: number): number => {
        const jaw: number = AutoMovieFilmSound.sampleDialogueMouth({
          track,
          actor,
          seconds,
        }).jaw;
        entry(actor).jaw = jaw;
        return jaw;
      },
      visemes: (
        actor: string,
        seconds: number,
      ): IAutoMovieHumanVisemeWeights => {
        const visemes: IAutoMovieHumanVisemeWeights =
          AutoMovieFilmSound.sampleDialogueMouth({
            track,
            actor,
            seconds,
          }).visemes;
        entry(actor).visemes = { ...visemes };
        return visemes;
      },
      voiceEffort: (actor: string, seconds: number): number => {
        const effort: number = AutoMovieFilmSound.sampleDialogueMouth({
          track,
          actor,
          seconds,
        }).voiceEffort;
        entry(actor).voiceEffort = effort;
        return effort;
      },
      channels: (actor: string, seconds: number): Record<string, number> => {
        const channels: Record<string, number> =
          AutoMovieFilmSound.sampleDialogueMouth({
            track,
            actor,
            seconds,
          }).channels ?? {};
        entry(actor).channels = { ...channels };
        return channels;
      },
    },
  };
}
