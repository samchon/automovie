import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";

/** Named links and attached sites of a single sweep, in its own axes. */
export function partFrames(rig: IAutoMovieResolvedRig, frames: Float64Array): (part: string | null) => IAutoMovieRigidTransform {
  return (part) => {
    const on = rig.rig.sites?.find((site) => site.id === part)?.on;
    const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
    assert.ok(link >= 0 && on?.type !== "loose", `${rig.rig.id} has no ${part}`);
    const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = frames.subarray(7 * link, 7 * link + 7);
    const frame = { position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } };
    return on === undefined ? frame : AutoMovieGeometryRigidTransform.prepareCompose(frame)(on.frame);
  };
}
