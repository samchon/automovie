import type { IAutoMovieInspectionTrail } from "@automovie/interface";
import * as THREE from "three";

import { readRenderInspectionPath } from "../inspection-identity/readRenderInspectionPath";
import type { IInspectionTrailRead } from "./IInspectionTrailRead";
import type { ISampleInspectionTrailsProps } from "./ISampleInspectionTrailsProps";
import type { ITrack } from "./ITrack";
import { MAXIMUM_INSPECTION_TRAIL_SAMPLES } from "./MAXIMUM_INSPECTION_TRAIL_SAMPLES";
import { TRAIL_STILL_DISTANCE } from "./TRAIL_STILL_DISTANCE";
import { ancestors } from "./ancestors";
import { compatibleRemount } from "./compatibleRemount";
import { sameAncestors } from "./sameAncestors";
import { selectTracks } from "./selectTracks";
import { stillPlacedAtPath } from "./stillPlacedAtPath";

/**
 * Read the selected paths after each awaited placement. The seek may return
 * the actual playback occurrence. Occurrence, object and ancestor changes
 * and missing samples end the current segment. An explicit supported remount
 * can continue inside one uninterrupted occurrence.
 */
export async function sampleInspectionTrails(
  props: ISampleInspectionTrailsProps,
): Promise<IAutoMovieInspectionTrail[]> {
  if (props.patterns.length === 0) return [];
  if (props.times.length === 0 || props.times.some((time) => time < 0))
    throw new Error("Trail times must be one or more nonnegative seconds");
  if (props.times.length > MAXIMUM_INSPECTION_TRAIL_SAMPLES)
    throw new Error(
      "A trail can request at most " +
        MAXIMUM_INSPECTION_TRAIL_SAMPLES +
        " samples",
    );
  const times: number[] = [...props.times].sort((a, b) => a - b);
  const tracks: ITrack[] = selectTracks(props.scene, props.patterns);
  const at: THREE.Vector3 = new THREE.Vector3();
  let scope: number | null = null;
  let previousSecond: number | undefined;
  for (const seconds of times) {
    if (props.current?.() === false) return [];
    const nextScope: number | null = await props.seek(seconds);
    if (props.current?.() === false) return [];
    props.scene.updateMatrixWorld(true);
    const boundary: boolean =
      scope !== nextScope ||
      (previousSecond !== undefined &&
        props.interrupted?.(previousSecond, seconds) === true);
    let missing: Map<string, ITrack> | undefined;
    for (const track of tracks) {
      if (
        track.object !== undefined &&
        stillPlacedAtPath(props.scene, track.object, track.path)
      )
        continue;
      track.object = undefined;
      (missing ??= new Map()).set(track.path, track);
    }
    scope = nextScope;
    previousSecond = seconds;
    if (missing !== undefined)
      props.scene.traverse((object: THREE.Object3D): void => {
        if (missing.size === 0) return;
        const path: string = readRenderInspectionPath({
          root: props.scene,
          object,
        });
        const track: ITrack | undefined = missing.get(path);
        if (track === undefined) return;
        track.object = object;
        missing.delete(path);
      });
    for (const track of tracks) {
      if (track.object === undefined) {
        track.active = undefined;
        track.previous = undefined;
        track.placed = undefined;
        continue;
      }
      at.setFromMatrixPosition(track.object.matrixWorld);
      const reading: IInspectionTrailRead | undefined = props.inspect?.(
        track.path,
        track.object,
        at,
      );
      const remounted: boolean =
        track.placed !== track.object ||
        !sameAncestors(track.object, track.parents);
      if (
        track.active !== undefined &&
        (boundary ||
          track.active.motion?.route?.id !== reading?.route?.id ||
          track.previous?.supportFrame !== reading?.supportFrame ||
          (remounted &&
            (nextScope === null ||
              !compatibleRemount(
                track.active.positions,
                at,
                track.previous,
                reading,
              ))))
      )
        track.active = undefined;
      if (track.active === undefined) {
        track.active = {
          times: [],
          positions: [],
          ...(reading === undefined
            ? {}
            : {
                motion: {
                  ...(reading.route === undefined
                    ? {}
                    : { route: reading.route }),
                  samples: [],
                },
              }),
        };
        track.segments.push(track.active);
      }
      if (remounted) track.parents = ancestors(track.object);
      track.placed = track.object;
      track.previous = reading;
      track.active.times.push(seconds);
      track.active.positions.push(at.x, at.y, at.z);
      if (reading !== undefined)
        track.active.motion?.samples.push(reading.sample);
    }
  }
  return tracks.flatMap(({ path, segments }) =>
    segments.map(({ times, positions, motion }): IAutoMovieInspectionTrail => {
      const source = motion === undefined ? {} : { motion };
      for (let k: number = 3; k < positions.length; k += 3)
        if (
          Math.hypot(
            positions[k]! - positions[0]!,
            positions[k + 1]! - positions[1]!,
            positions[k + 2]! - positions[2]!,
          ) > TRAIL_STILL_DISTANCE
        )
          return { path, times, positions, stationary: false, ...source };
      return { path, times, positions, stationary: true, ...source };
    }),
  );
}
