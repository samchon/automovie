import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";

import { indexNames } from "./indexNames";

/** Named links and attached sites of a single sweep, in its own axes. */
export function partFrames(
  rig: IAutoMovieResolvedRig,
  frames: Float64Array,
  names = partFrames.prepare(rig),
): (part: string | null) => IAutoMovieRigidTransform {
  return (part) => {
    const on = part === null ? undefined : rig.rig.sites?.[names.site(part)]?.on;
    const link = part === null ? 0 : names.link(on?.id ?? part);
    assert.ok(link >= 0 && on?.type !== "loose", `${rig.rig.id} has no ${part}`);
    const i = 7 * link;
    const frame = {
      position: { x: frames[i] ?? 0, y: frames[i + 1] ?? 0, z: frames[i + 2] ?? 0 },
      rotation: { x: frames[i + 3] ?? 0, y: frames[i + 4] ?? 0, z: frames[i + 5] ?? 0, w: frames[i + 6] ?? 1 },
    };
    return on === undefined ? frame : AutoMovieGeometryRigidTransform.prepareCompose(frame)(on.frame);
  };
}
export namespace partFrames {
  /** A sweep changes the frames but never the names or their offsets. */
  export function prepare(rig: IAutoMovieResolvedRig) {
    return {
      site: indexNames(rig.rig.sites ?? [], ({ id }) => id),
      link: indexNames(rig.links, ({ id }) => id),
    };
  }
}
