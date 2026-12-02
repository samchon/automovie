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
  if (keys.length < 2 || keys[0]!.time !== 0)
    throw new Error("Give the link track at least two keys starting at zero");
  const admit: ReturnType<
    typeof AutoMovieEngineAffordanceArticulation.prepareInput
  > = AutoMovieEngineAffordanceArticulation.prepareInput(sites, articulation);

  const samples: readonly withHumanStagePropLink.IKey[] = keys.map(
    (
      key: withHumanStagePropLink.IKey,
      index: number,
    ): withHumanStagePropLink.IKey => {
      if (index > 0 && key.time <= keys[index - 1]!.time)
        throw new Error("Link key seconds must be strictly increasing");
      if (!admit(key.degrees).success)
        throw new Error(`Inadmissible hinge travel at link key ${index}`);
      return { ...key };
    },
  );
  const last: withHumanStagePropLink.IKey = samples[samples.length - 1]!;
  const track: IAutoMovieMotionHumanProp.ITrack = {
    articulation,
    start,
    duration: last.time,
    travel: prepareTravel(samples, last),
  };
  return { ...prop, tracks: [...(prop.tracks ?? []), track] };
}

/* Prepare the segment search and easing for the admitted hinge keys. */
function prepareTravel(
  samples: readonly withHumanStagePropLink.IKey[],
  last: withHumanStagePropLink.IKey,
): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      samples.length,
      (i: number): number => samples[i]!.time,
    );
  const segments: readonly ((t: number) => number)[] = samples
    .slice(0, -1)
    .map((from: withHumanStagePropLink.IKey, i: number) => {
      const to: withHumanStagePropLink.IKey = samples[i + 1]!;
      const start: number = from.time;
      const length: number = to.time - start;
      const degrees: number = from.degrees;
      const delta: number = to.degrees - degrees;
      return (t: number): number => degrees + share((t - start) / length) * delta;
    });
  return (t: number): number => {
    if (t <= 0) return samples[0]!.degrees;
    if (t >= last.time) return last.degrees;

    // The first key is at zero, so it has begun at every interior second.
    return segments[firstAfter(t) - 1]!(t);
  };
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
    time: number;
    /*
     * Hinge travel in degrees.
     */
    degrees: number;
  }
}
