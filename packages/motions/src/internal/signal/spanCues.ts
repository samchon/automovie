import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";
import type { ISignalTrack } from "./ISignalTrack";

/**
 * The values of all coordinates that a table of shapes names, at the times of its cues.
 *
 * Every change is centred on the edge between two cues. So a cue holds its shape from half a
 * change after its begin to half a change before its end, or has it in its middle.
 */
export function spanCues<Shape extends string>({
  shapes,
  owns,
  cues,
  change,
}: Pick<
  AutoMovieMotionSignal.ISpeak<Shape>,
  "shapes" | "owns" | "cues" | "change"
>): { readonly lasts: number; readonly tracks: readonly ISignalTrack[] } {
  const half: number = change / 2;
  const lasts: number = cues[cues.length - 1]!.end + half;
  const marks: readonly IMark<Shape>[] = [
    ...rests(0, cues[0].begin - half),
    ...cues.flatMap((cue, index): readonly IMark<Shape>[] => {
      const next: AutoMovieMotionSignal.ISpeak.ICue<Shape> | undefined = cues[index + 1];
      const shown = (second: number): IMark<Shape> => ({ second, cue });
      return [
        ...(cue.end - cue.begin > change
          ? [shown(cue.begin + half), shown(cue.end - half)]
          : [shown((cue.begin + cue.end) / 2)]),
        ...(next !== undefined && next.begin - cue.end > change
          ? rests(cue.end + half, next.begin - half)
          : []),
      ];
    }),
    { second: lasts, cue: null },
  ];
  const all: readonly AutoMovieMotionSignal.ISpeak.IChange[] = [
    ...owns,
    ...Object.values<readonly AutoMovieMotionSignal.ISpeak.IChange[]>(shapes).flat(),
  ];
  const named = new Map(all.map(({ of, axis }) => [nameOf({ of, axis }), { of, axis }]));
  return {
    lasts,
    tracks: [...named].map(([name, coordinate]): ISignalTrack => {
      const own = owns.find((owned) => nameOf(owned) === name);
      return {
        ...coordinate,
        owned: own !== undefined,
        keys: marks.map(({ second, cue }) => ({
          second,
          value:
            (own?.value ?? 0) +
            (cue === null
              ? 0
              : (cue.share ?? 1) *
                (shapes[cue.shape].find((change) => nameOf(change) === name)?.value ?? 0)),
        })),
      };
    }),
  };
}

/** A second at which a shape shows, or none. */
interface IMark<Shape extends string> {
  readonly second: number;
  readonly cue: AutoMovieMotionSignal.ISpeak.ICue<Shape> | null;
}

/** Rest between two seconds. One key where no time lies between them. */
function rests(from: number, to: number): readonly { readonly second: number; readonly cue: null }[] {
  return to > from
    ? [{ second: from, cue: null }, { second: to, cue: null }]
    : [{ second: from, cue: null }];
}

/** One name for a coordinate, as a rig has it. */
function nameOf({ of, axis }: AutoMovieMotionSignal.ICoordinate): string {
  return JSON.stringify([of, axis ?? null]);
}
