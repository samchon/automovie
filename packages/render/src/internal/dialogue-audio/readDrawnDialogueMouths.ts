import type { IAutoMovieDrawnMouth } from "@automovie/interface";

import type { IDialogueMouthRecord } from "./IDialogueMouthRecord";

/** Copies of what the subject read since the last clear, one per actor. */
export function readDrawnDialogueMouths(
  record: IDialogueMouthRecord,
): IAutoMovieDrawnMouth[] {
  return [...record.read.values()].map(
    (mouth: IAutoMovieDrawnMouth): IAutoMovieDrawnMouth => ({
      actor: mouth.actor,
      ...(mouth.jaw === undefined ? {} : { jaw: mouth.jaw }),
      ...(mouth.visemes === undefined ? {} : { visemes: { ...mouth.visemes } }),
      ...(mouth.voiceEffort === undefined ? {} : { voiceEffort: mouth.voiceEffort }),
      ...(mouth.channels === undefined ? {} : { channels: { ...mouth.channels } }),
    }),
  );
}
