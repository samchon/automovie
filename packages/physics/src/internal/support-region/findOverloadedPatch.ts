import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IOverloadedPatch } from "./IOverloadedPatch";
import type { IPressurePatch } from "./IPressurePatch";

/**
 * Find the patch whose limit a balanced load passes, however the pressure is divided.
 *
 * The least that one patch has to press, with the others pressing anywhere on their own corners, is a
 * linear program in the pressures. Its dual is a height over the plane that is at most 1 on the corners
 * of the patch and at most 0 on all others. A best such height rises across a side of the patch or of
 * the others, so trying the normals of all sides finds that least exactly: the patch presses at least
 * `force * (c - o) / (x - o)`, with `c` the centre, `x` the farthest corner of the patch and `o` the
 * farthest of the others along the normal. The patches give no pull, and a centre beyond all corners is
 * no limit of a single patch.
 *
 * @param props.normal Unit normal of the one plane.
 * @param props.force Total force along the normal, newtons.
 * @param props.centre Where the resultant of the pressure has to act, metres.
 * @returns The patch that misses by the largest moment along its tightest normal, or null.
 */
export function findOverloadedPatch({
  normal,
  patches,
  force,
  centre,
}: {
  readonly normal: IAutoMovieVector3;
  readonly patches: readonly IPressurePatch[];
  readonly force: number;
  readonly centre: IAutoMovieVector3;
}): IOverloadedPatch | null {
  let found: IOverloadedPatch | null = null;
  for (let i: number = 0; i < patches.length; ++i) {
    const { corners, most } = patches[i]!;
    // No patch is asked for more than the whole force while the centre lies within the corners.
    if (!(most < force) || corners.length === 0) continue;
    const rest: IAutoMovieVector3[] = [];
    for (let j: number = 0; j < patches.length; ++j)
      if (j !== i) for (const corner of patches[j]!.corners) rest.push(corner);
    if (rest.length === 0) continue;
    const origin: IAutoMovieVector3 = corners[0]!;
    let least: number = -Infinity;
    let excess: number = 0;

    const read = (line: IAutoMovieVector3): void => {
      const along = (point: IAutoMovieVector3): number =>
        AutoMovieGeometryVector3.dot(line, AutoMovieGeometryVector3.subtract(point, origin));
      let reach: number = -Infinity;
      for (const corner of corners) reach = Math.max(reach, along(corner));
      let others: number = -Infinity;
      for (const corner of rest) others = Math.max(others, along(corner));
      const at: number = along(centre);
      if (!(reach > others && at > others && at <= reach)) return;
      const asked: number = (force * (at - others)) / (reach - others);
      const missed: number = force * (at - others) - most * (reach - others);
      // What the rounding of these products alone can make is no proof.
      if (!(missed > 64 * Number.EPSILON * force * (Math.abs(at) + Math.abs(others) + Math.abs(reach)))) return;
      if (asked > least) [least, excess] = [asked, missed];
    };
    for (const set of [corners, rest])
      for (let a: number = 0; a < set.length; ++a)
        for (let b: number = a + 1; b < set.length; ++b) {
          const side: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(normal, AutoMovieGeometryVector3.subtract(set[b]!, set[a]!));
          const length: number = AutoMovieGeometryVector3.length(side);
          if (length === 0) continue;
          const line: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(side, 1 / length);
          read(line);
          read(AutoMovieGeometryVector3.scale(line, -1));
        }
    // Two points span no side of their own kind. The line between them is then the only normal.
    if (corners.length === 1 && rest.length === 1) {
      const apart: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(corners[0]!, rest[0]!);
      const flat: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(apart, normal, -AutoMovieGeometryVector3.dot(apart, normal));
      const length: number = AutoMovieGeometryVector3.length(flat);
      if (length > 0) read(AutoMovieGeometryVector3.scale(flat, 1 / length));
    }
    if (least > -Infinity && (found === null || excess > found.excess)) found = { patch: i, least, excess };
  }
  return found;
}
