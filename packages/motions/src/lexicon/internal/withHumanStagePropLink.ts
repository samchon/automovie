import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

/*
 * Attach an authored swing and settle to a digital stage prop's link hinge.
 *
 * Keyframes give hinge travel in degrees at seconds relative to a film instant.
 * The connecting curve stays between neighbouring travels and settles at each
 * key. The performance places and retains the final state. This track gives the
 * connector and its terminal part the same articulation.
 * Parameter prop: A digital prop with a poseable `link` hinge.
 * Parameter start: The film second or schedule cue the track starts at.
 * Parameter keys: At least two ordered keys, starting at zero seconds.
 * Returns: The prop with the new track appended.
 * For a missing hinge or inadmissible time or hinge travel.
 */
export function withHumanStagePropLink(
  prop: IAutoMovieMotionHumanProp,
  start: IAutoMovieMotionHumanProp.ITrack["start"],
  keys: readonly withHumanStagePropLink.IKey[],
): IAutoMovieMotionHumanProp {
  const articulation: string = "link";
  const sites: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const hinge: IAutoMovieAffordance | undefined = [...sites].reverse().find(
    ({ id }: IAutoMovieAffordance): boolean => id === articulation,
  );
  if (hinge?.kind !== "hinge" || prop.articulate === undefined)
    throw new Error(`${prop.subject}.link requires a poseable hinge`);
  if (keys.length < 2 || keys[0]!.seconds !== 0)
    throw new Error("Give the link track at least two keys starting at zero");
  const admit: ReturnType<
    typeof AutoMovieEngineAffordanceArticulation.prepareInput
  > = AutoMovieEngineAffordanceArticulation.prepareInput(sites, articulation);

  const samples: readonly withHumanStagePropLink.IKey[] = keys.map(
    (
      key: withHumanStagePropLink.IKey,
      index: number,
    ): withHumanStagePropLink.IKey => {
      if (index > 0 && key.seconds <= keys[index - 1]!.seconds)
        throw new Error("Link key seconds must be strictly increasing");
      if (!admit(key.degrees).success)
        throw new Error(`Inadmissible hinge travel at link key ${index}`);
      return { ...key };
    },
  );
  const last: withHumanStagePropLink.IKey = samples[samples.length - 1]!;
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      samples.length,
      (i: number): number => samples[i]!.seconds,
    );
  const track: IAutoMovieMotionHumanProp.ITrack = {
    articulation,
    start,
    duration: last.seconds,
    travel: (t: number): number => {
      if (t <= 0) return samples[0]!.degrees;
      if (t >= last.seconds) return last.degrees;

      // The segment holding the second: the last key that has begun and the
      // next one. The first key is at 0 (checked above), so for a `t` above 0
      // it has begun and the index is not below 0.
      const lower: number = firstAfter(t) - 1;
      const from: withHumanStagePropLink.IKey = samples[lower]!;
      const to: withHumanStagePropLink.IKey = samples[lower + 1]!;
      const u: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        (t - from.seconds) / (to.seconds - from.seconds),
      );
      return from.degrees + u * (to.degrees - from.degrees);
    },
  };
  return { ...prop, tracks: [...(prop.tracks ?? []), track] };
}

/*
 * One key on a scene-authored link track.
 */
export namespace withHumanStagePropLink {
  /*
   * Hinge travel at a track-local instant.
   */
  export interface IKey {
    /*
     * Seconds after the track begins.
     */
    seconds: number;
    /*
     * Hinge travel in degrees.
     */
    degrees: number;
  }
}
