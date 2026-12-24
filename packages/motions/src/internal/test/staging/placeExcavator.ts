import type { IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { EXCAVATOR } from "./EXCAVATOR";
import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { excavatorPose } from "./excavatorPose";
import { turnedBy } from "../../statement/turnedBy";

/**
 * An excavator on standing tracks, whose house turns by `swing` and whose `boom`, `stick`
 * and `bucket` are hinges. All bars lie level along +Z when every hinge is at 0.
 *
 * Its sites are the `teeth`, whose +Z runs along the bucket, and the point `hook` at the
 * same place. How its mass is divided is unknown, so no link states one.
 *
 * @reference arXiv 2609.16696, equation 20: ranges and rest angles of boom, stick and bucket.
 * @reference arXiv 2501.01430, figure 6: steady speeds of boom and stick, read off a curve
 *   of a machine of 4 t. The speed of the bucket and the two seconds in which each hinge
 *   reaches its speed are test data, and the speed of the swing is the one that a dealer
 *   states for the class.
 * @param props.facing Degrees by which the tracks are turned about the vertical.
 * @param props.start Where the teeth are at the begin: radius, height and pitch.
 */
export function placeExcavator(props: {
  readonly id: string;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly start: readonly [radius: number, height: number, pitch: number];
}): IAutoMovieStagingBody {
  const { id, at, facing = 0, start } = props;
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const axis = (name: string, range: IAutoMovieRigAxis["range"], rest: number, speed: number): IAutoMovieRigAxis => ({
    id: "about", motion: "turn", direction: name === "swing" ? { x: 0, y: 1, z: 0 } : { x: -1, y: 0, z: 0 }, range, rest, speed, acceleration: speed / 2,
  });
  const joint = (name: string, parent: string, child: string, position: IAutoMovieVector3, own: IAutoMovieRigAxis): IAutoMovieRigJoint =>
    ({ id: name, parent, child, frame: { position, rotation: level }, motion: { type: "axes", axes: [own] } });
  const bar = (name: string, from: number, to: number, height: number, radius: number): IAutoMovieRigLink => ({
    id: name, mass: null,
    solids: [{
      kind: "capsule", id: `${name}Hull`, material: "steel", radius, halfLength: (to - from) / 2 - radius,
      transform: { position: { x: 0, y: height, z: (from + to) / 2 }, rotation: turnedBy("x", 90) },
    }],
  });
  const site = (name: string, rotation: ReturnType<typeof turnedBy>): IAutoMovieRigSite =>
    ({ id: name, material: "steel", surface: { type: "point" }, on: { type: "link", id: "bucketLink", frame: { position: { x: 0, y: 0, z: EXCAVATOR.bucket }, rotation } } });
  const pose = excavatorPose(...start);
  return {
    id, location: STAGE_LOCATION, fixed: true,
    start: {
      in: { type: "world" }, place: { position: at, rotation: turnedBy("y", facing) },
      values: [{ of: "swing", value: 0 }, { of: "boom", value: pose.boom }, { of: "stick", value: pose.stick }, { of: "bucket", value: pose.bucket }],
    },
    rig: {
      type: "rig", id, location: STAGE_LOCATION,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        bar("tracks", -1.8, 1.8, 0.5, 0.5), bar("house", -1.8, 1, 0.6, 0.6),
        bar("boomLink", 0, EXCAVATOR.boom, 0, 0.3), bar("stickLink", 0, EXCAVATOR.stick, 0, 0.2), bar("bucketLink", 0, EXCAVATOR.bucket, 0, 0.3),
      ],
      joints: [
        joint("swing", "tracks", "house", { x: 0, y: 1, z: 0 }, axis("swing", null, 0, 59.4)),
        joint("boom", "house", "boomLink", { x: 0, y: EXCAVATOR.height - 1, z: EXCAVATOR.ahead }, axis("boom", { least: -8, most: 75 }, 30, 16)),
        joint("stick", "boomLink", "stickLink", { x: 0, y: 0, z: EXCAVATOR.boom }, axis("stick", { least: -172, most: -22 }, -100, 23)),
        joint("bucket", "stickLink", "bucketLink", { x: 0, y: 0, z: EXCAVATOR.stick }, axis("bucket", { least: -160, most: 60 }, -20, 23)),
      ],
      sites: [site("teeth", level), site("hook", turnedBy("x", 90))],
    },
  };
}
