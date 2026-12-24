import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import type { IExportCut } from "./IExportCut";
import { neighbourFloat32 } from "./neighbourFloat32";

/**
 * Write out the keys of a looping track over an interval of the shot clock.
 *
 * A repeated cycle starts anew at its seam and a mirrored one runs back from it.
 * A stepped track gets a key where its value changes. At the turn of a mirrored
 * cycle, and at a key passed backwards, the player shows the later key's value
 * for that instant alone, which no held value can state, so the value held from
 * there on is written. Any other track that jumps at a seam gets the end of the
 * cycle one binary32 step before the beginning of the next, since the file has
 * one value for each time.
 *
 * @returns Null when two changes fall on one output second.
 */
export function repeatExportTrack(props: {
  /** Track of a clip whose duration is positive. */
  readonly track: IAutoMovieTrack;
  readonly clip: Pick<IAutoMovieClip, "duration" | "loop">;
  /** First and last source second that is wanted. */
  readonly start: number;
  readonly end: number;
  /** Output second of a source second. */
  readonly instant: (second: number) => number;
  /** Value of the track at a second of its own clip. */
  readonly read: (second: number) => number[];
}): { readonly times: number[]; readonly cuts: Map<number, IExportCut> } | null {
  const { track, start, end, read }: typeof props = props;
  const { duration, loop }: typeof props.clip = props.clip;
  const step: boolean = track.interpolation === "step";
  const times: number[] = [];
  const cuts: Map<number, IExportCut> = new Map();
  // Clip seconds where a cycle has a key, both of its ends included.
  const inner: number[] = track.times.filter(
    (time: number): boolean => time > 0 && time < duration,
  );
  const ends: number[] = [0, ...inner, duration];
  let held: number[] | undefined;
  for (
    let cycle: number = Math.floor(start / duration);
    cycle * duration <= end;
    ++cycle
  ) {
    const back: boolean = loop === "mirror" && cycle % 2 === 1;
    const places: number[] = back ? ends.slice().reverse() : ends;
    // The last place of a cycle is the first of the next.
    for (let i: number = 0; i < places.length - 1; ++i) {
      const place: number = places[i]!;
      const second: number =
        cycle * duration + (back ? duration - place : place);
      // The value from here on: a step played backwards holds its earlier key.
      const at: number[] = read(step && back ? places[i + 1]! : place);
      const before: number[] =
        held ?? (i > 0 || loop === "mirror" || step ? at : read(duration));
      held =
        step ? at : i === places.length - 2 && loop === "repeat" ? read(duration) : undefined;
      if (second < start || second > end) continue;
      const time: number = props.instant(second);
      if (sameState(track, before, at)) {
        if (step && times.length > 0) continue;
        if (!append(time, { before: at, at })) return null;
      } else if (step) {
        if (!append(time, { before, at })) return null;
      } else if (time === 0) {
        if (!append(time, { before: at, at })) return null;
      } else {
        const upper: number = Math.min(
          props.instant(end),
          neighbourFloat32(time, "up"),
        );
        const lower: number = neighbourFloat32(upper, "below");
        if (
          !append(lower, { before, at: before }) ||
          !append(upper, { before: at, at })
        )
          return null;
      }
    }
  }
  return { times, cuts };

  function append(time: number, cut: IExportCut): boolean {
    if (time < 0 || (times.length > 0 && time <= times[times.length - 1]!))
      return false;
    times.push(time);
    cuts.set(time, cut);
    return true;
  }
}

/** Whether two values are one state. A quaternion and its negative are one turn. */
function sameState(
  track: IAutoMovieTrack,
  a: readonly number[],
  b: readonly number[],
): boolean {
  const { channel }: IAutoMovieTrack = track;
  const turn: boolean = channel.kind === "node"
    ? channel.path === "rotation"
    : channel.kind === "pointer" && channel.valueType === "quaternion";
  return (
    a.every((value: number, i: number): boolean => value === b[i]) ||
    (turn && a.every((value: number, i: number): boolean => value === -b[i]!))
  );
}
