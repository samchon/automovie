import { AutoMovieEngineEffect } from "@automovie/engine";
import {
  IAutoMovieFilmTimeline,
  type IAutoMovieFilmEffectCurrentIdentity,
} from "@automovie/interface";

/**
 * Build the existing production/film/compile identity from a timeline and
 * compute its executable edit fingerprint through the real engine owner. This
 * supplies the identity consumed by the effect cases, not an independent
 * fingerprint oracle.
 */
export function filmEffectIdentity(
  timeline: IAutoMovieFilmTimeline,
): IAutoMovieFilmEffectCurrentIdentity {
  return {
    production: "production",
    film: timeline.id,
    compileFingerprint: timeline.inputFingerprint,
    editFingerprint:
      AutoMovieEngineEffect.productionFilmEffectEditFingerprint(timeline),
  };
}
