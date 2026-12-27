import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieResolvedRig, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsReach, AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";

import { assure } from "../staging/assure";

/**
 * How far a foot lies from the joint that ties its limb to the trunk while the trunk is beside its
 * rest over the foot, and what no pose of the limb goes beyond, metres.
 *
 * @param props.trunk Metres by which the trunk has gone, in axes of which `+Y` is up and `+Z` ahead.
 * @param props.stands Attitude of the root in those axes.
 */
export function reachOfStand(props: {
  readonly rig: IAutoMovieResolvedRig;
  readonly foot: string;
  readonly trunk: IAutoMovieVector3;
  readonly stands: IAutoMovieQuaternion;
}): { readonly asked: number; readonly least: number; readonly most: number } {
  const { rig, foot, trunk, stands } = props;
  const site = rig.sites.find(({ id }) => id === foot);
  const on = rig.rig.sites?.find(({ id }) => id === foot)?.on;
  assure(site !== undefined && on?.type === "link", `no link carries ${foot}`);
  let limb: number = site.link;
  while (rig.links[limb]!.parent > 0) limb = rig.links[limb]!.parent;
  const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  const level: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const root = { position: { x: 0, y: 0, z: 0 }, rotation: level };
  const swept = AutoMovieKinematicsTreeSweep.sweep({ rig, want: {}, pose: { body: 0, root, values, velocity: null, rates: null } });
  assure(swept.success, () => JSON.stringify(swept));
  const place = (link: number): IAutoMovieVector3 => {
    const [x, y, z] = swept.value.frames.subarray(7 * link);
    return { x: x!, y: y!, z: z! };
  };
  const [, , , x, y, z, w] = swept.value.frames.subarray(7 * site.link);
  const tip: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    place(site.link), AutoMovieGeometryQuaternion.rotateVector({ x: x!, y: y!, z: z!, w: w! }, on.frame.position),
  );
  const joint: IAutoMovieVector3 = place(limb);
  const bound = AutoMovieKinematicsReach.bound({
    rig, free: null, values, from: { link: 0, transform: { position: joint, rotation: level } }, to: { link: site.link, transform: on.frame },
  });
  assure(bound.success, () => JSON.stringify(bound));
  const rested: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(stands, AutoMovieGeometryVector3.subtract(tip, joint));
  const { x: aside, y: up, z: ahead } = AutoMovieGeometryVector3.subtract(rested, trunk);
  return { asked: Math.sqrt(aside * aside + up * up + ahead * ahead), least: bound.value.least, most: bound.value.most };
}
