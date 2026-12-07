import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { sortIndexedHumanCues } from "./sortIndexedHumanCues";

/** Interleave line boundaries and emphasis cues, refusing instants outside their line. */
export function createHumanDialogueCues(
  lines: readonly IAutoMovieMotionHumanCue.ILine[],
): IAutoMovieScheduleCue[] {
  return sortIndexedHumanCues(
    lines
      .flatMap(
        (
          line: IAutoMovieMotionHumanCue.ILine,
          index: number,
        ): IAutoMovieScheduleCue[] => {
          if (line.end < line.start)
            throw new Error(`Line ${index} ends before it starts`);
          function inside(
            name: string,
            list: readonly number[] = [],
          ): IAutoMovieScheduleCue[] {
            return list.map((t: number): IAutoMovieScheduleCue => {
              if (t < line.start || t > line.end)
                throw new Error(
                  `Line ${index} has ${name === "accent" ? "an accent" : "a phrase end"} at ${t} s, outside its ${line.start} to ${line.end} s`,
                );
              return { name, time: t };
            });
          }
          return [
            { name: "lineStart", time: line.start },
            ...inside("accent", line.accents),
            ...inside("phraseEnd", line.phrases),
            { name: "lineEnd", time: line.end },
          ];
        },
      )
      .map((cue, order) => ({ cue, order })),
  );
}
