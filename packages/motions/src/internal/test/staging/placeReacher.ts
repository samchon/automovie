import type { IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { REACHER_HEIGHT } from "./REACHER_HEIGHT";
import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { turnedBy } from "../../statement/turnedBy";

/**
 * A standing post with an arm of two equal bars and the site `tip` at its end.
 *
 * `turn` swings the arm about the vertical, `lift` raises the first bar and `bend` the
 * second one against it. With all three at 0 the arm lies level along +Z. Nothing on it
 * has a name of a limb, so an act that works on it needs none.
 *
 * @param props.length Metres of each bar.
 * @param props.facing Degrees by which the post is turned about the vertical.
 */
export function placeReacher(props: {
  readonly id: string;
  readonly length: number;
  readonly at: IAutoMovieVector3;
  readonly facing?: number;
  readonly values?: Readonly<Partial<Record<"turn" | "lift" | "bend", number>>>;
}): IAutoMovieStagingBody {
  const { id, length, at, facing = 0, values = {} } = props;
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const axis = (name: string, direction: IAutoMovieVector3, least: number, most: number, rest: number): IAutoMovieRigAxis =>
    ({ id: name, motion: "turn", direction, range: { least, most }, rest, speed: 720, acceleration: 7200 });
  const joint = (name: string, parent: string, child: string, position: IAutoMovieVector3, own: IAutoMovieRigAxis): IAutoMovieRigJoint =>
    ({ id: name, parent, child, frame: { position, rotation: level }, motion: { type: "axes", axes: [own] } });
  const across: number = (2 * length ** 2) / 12;
  const bar = (name: string): IAutoMovieRigLink => ({
    id: name,
    mass: { mass: 2, centre: { x: 0, y: 0, z: length / 2 }, moments: { x: across, y: across, z: 0.0004 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{
      kind: "capsule", id: `${name}Hull`, material: "steel", radius: 0.02, halfLength: length / 2 - 0.02,
      transform: { position: { x: 0, y: 0, z: length / 2 }, rotation: turnedBy("x", 90) },
    }],
  });
  return {
    id, location: STAGE_LOCATION, fixed: true,
    start: {
      in: { type: "world" }, place: { position: at, rotation: turnedBy("y", facing) },
      values: [{ of: "turn", value: values.turn ?? 0 }, { of: "lift", value: values.lift ?? 40 }, { of: "bend", value: values.bend ?? -80 }],
    },
    rig: {
      type: "rig", id, location: STAGE_LOCATION,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "post", mass: null,
          solids: [{
            kind: "box", id: "postHull", material: "steel", halfExtents: { x: 0.05, y: REACHER_HEIGHT / 2, z: 0.05 },
            transform: { position: { x: 0, y: REACHER_HEIGHT / 2, z: 0 }, rotation: level },
          }],
        },
        { id: "hub", mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } }, solids: [] },
        bar("near"), bar("far"),
      ],
      joints: [
        joint("turn", "post", "hub", { x: 0, y: REACHER_HEIGHT, z: 0 }, axis("about", { x: 0, y: 1, z: 0 }, -170, 170, 0)),
        joint("lift", "hub", "near", { x: 0, y: 0, z: 0 }, axis("about", { x: -1, y: 0, z: 0 }, -60, 100, 40)),
        joint("bend", "near", "far", { x: 0, y: 0, z: length }, axis("about", { x: -1, y: 0, z: 0 }, -160, -5, -80)),
      ],
      sites: [{
        id: "tip", material: "steel", surface: { type: "point" },
        on: { type: "link", id: "far", frame: { position: { x: 0, y: 0, z: length }, rotation: turnedBy("x", 90) } },
      }],
    },
  };
}
