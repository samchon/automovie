import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import type { IInspectionTrailSegment } from "./IInspectionTrailSegment";
import type { IKeptTrailMoments } from "./IKeptTrailMoments";
import type { ISampleInspectionTrailsProps } from "./ISampleInspectionTrailsProps";
import type { ITrack } from "./ITrack";
import type { ITrailMoment } from "./ITrailMoment";
import { TRAIL_STILL_DISTANCE } from "./TRAIL_STILL_DISTANCE";
import { collectTrailChannels } from "./collectTrailChannels";
import { cutTrailSegments } from "./cutTrailSegments";
import { readTrailMoment } from "./readTrailMoment";
import { selectTracks } from "./selectTracks";

/**
 * Read the selected paths after each awaited placement. The seek may return
 * the actual playback occurrence. Occurrence, object and ancestor changes
 * and missing samples end the current segment. An explicit supported remount
 * can continue inside one uninterrupted occurrence. A second whose moment is
 * kept from an earlier sampling is not placed again, except the second to
 * place last. When the paths that its scene holds differ from the ones read
 * before it, every second is read again for them.
 */
export async function sampleInspectionTrails(
  props: ISampleInspectionTrailsProps,
): Promise<IAutoMovieInspectionTrail[]> {
  if (props.patterns.length === 0) return [];
  if (props.times.length === 0 || props.times.some((time) => time < 0))
    throw new Error("Trail times must be one or more nonnegative seconds");
  const times: number[] = [...props.times].sort((a, b) => a - b);
  let tracks: ITrack[] = selectTracks(props.scene, props.patterns);
  const pathsOf = (selected: readonly ITrack[]): string =>
    JSON.stringify(selected.map(({ path }) => path));
  const kept: IKeptTrailMoments = props.kept ?? {
    paths: pathsOf(tracks),
    moments: new Map(),
  };
  const moments: Map<number, ITrailMoment> = kept.moments;
  const follow = (): void => {
    const paths: string = pathsOf(tracks);
    if (kept.paths === paths) return;
    kept.paths = paths;
    moments.clear();
  };
  follow();
  const wanted: ReadonlySet<number> = new Set(times);
  for (const seconds of moments.keys())
    if (!wanted.has(seconds)) moments.delete(seconds);
  const last: number | undefined = props.last;
  // A second round follows only a change of paths at the last second.
  for (let round: number = 0; round < 2; ++round) {
    for (const seconds of wanted) {
      if (props.current?.() === false) return [];
      if (seconds === last || moments.has(seconds)) continue;
      const scope: number | null = await props.seek(seconds);
      if (props.current?.() === false) return [];
      moments.set(seconds, readTrailMoment(props, tracks, scope));
    }
    if (last === undefined) break;
    if (props.current?.() === false) return [];
    const scope: number | null = await props.seek(last);
    if (props.current?.() === false) return [];
    const followed: string = kept.paths;
    tracks = selectTracks(props.scene, props.patterns);
    if (round === 0) follow();
    moments.set(last, readTrailMoment(props, tracks, scope));
    if (kept.paths === followed) break;
  }
  const ordered: ITrailMoment[] = times.map((seconds) => moments.get(seconds)!);
  const breaks: boolean[] = ordered.map(
    ({ scope }, k): boolean =>
      k > 0 &&
      (scope !== ordered[k - 1]!.scope ||
        props.interrupted?.(times[k - 1]!, times[k]!) === true),
  );
  return tracks.flatMap(({ path }) =>
    cutTrailSegments(path, times, ordered, breaks).map(
      (
        { times, positions, reads }: IInspectionTrailSegment,
      ): IAutoMovieInspectionTrail => {
        const source: Pick<IAutoMovieInspectionTrail, "samples" | "channels"> = {
          ...(reads.length === 0
            ? {}
            : { samples: reads.map(({ sample }) => sample) }),
          channels: collectTrailChannels(reads.map(({ channels }) => channels)),
        };
        for (let k: number = 3; k < positions.length; k += 3)
          if (
            AutoMovieGeometryMath.hypot(
              positions[k]! - positions[0]!,
              positions[k + 1]! - positions[1]!,
              positions[k + 2]! - positions[2]!,
            ) > TRAIL_STILL_DISTANCE
          )
            return { path, times, positions, stationary: false, ...source };
        return { path, times, positions, stationary: true, ...source };
      },
    ),
  );
}
