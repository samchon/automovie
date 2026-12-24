import type { IAutoMovieDirections, IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { turnedBy } from "../../statement/turnedBy";
import { walkerHips } from "./walkerHips";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

/**
 * A trunk of 20 kg on any number of legs without mass, each with two bars of 0.3 m and the
 * site `foot0`, `foot1` and so on. `flank0` and `flank1` are sites on the sides of the trunk
 * that point along +X and -X.
 *
 * So its centre of mass is the origin of its root, whatever the legs do.
 *
 * @param props.legs Number of legs.
 * @param props.height Metres of the hips over the ground at the begin.
 * @param props.speed Metres per second along +Z at the begin.
 * @param props.x Metres along +X at which it begins. Absent, 0.
 */
export function placeWalker(props: { readonly id: string; readonly legs: number; readonly height: number; readonly speed: number; readonly x?: number }): IAutoMovieStagingBody {
  const { id, legs, height, speed, x = 0 } = props;
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const axis = (name: string, direction: IAutoMovieVector3, least: number, most: number, rest: number): IAutoMovieRigAxis =>
    ({ id: name, motion: "turn", direction, range: { least, most }, rest, speed: 1080, acceleration: 10800 });
  const bar = (name: string): IAutoMovieRigLink => ({
    id: name, mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{ kind: "capsule", id: `${name}Hull`, material: "rubber", radius: 0.015, halfLength: 0.135, transform: { position: { x: 0, y: -0.15, z: 0 }, rotation: level } }],
  });
  const hips: readonly IAutoMovieVector3[] = walkerHips(legs);
  const rest: number = (Math.acos(height / 0.6) * 180) / Math.PI;
  return {
    id, location: STAGE_LOCATION,
    start: {
      in: { type: "world" }, place: { position: { x, y: height, z: 0 }, rotation: level }, velocity: { linear: { x: 0, y: 0, z: speed } },
      values: hips.flatMap((_: IAutoMovieVector3, leg: number) => [{ of: `hip${leg}`, axis: "swing", value: -rest }, { of: `knee${leg}`, value: 2 * rest }]),
    },
    rig: {
      type: "rig", id, location: STAGE_LOCATION,
      materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "trunk", mass: { mass: 20, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.6, y: 0.8, z: 0.3 }, products: { x: 0, y: 0, z: 0 } },
          solids: [{ kind: "box", id: "trunkHull", material: "rubber", halfExtents: { x: 0.1, y: 0.05, z: 0.3 }, transform: { position: { x: 0, y: 0.06, z: 0 }, rotation: level } }],
        },
        ...hips.flatMap((_: IAutoMovieVector3, leg: number) => [bar(`thigh${leg}`), bar(`shank${leg}`)]),
      ],
      joints: hips.flatMap((hip: IAutoMovieVector3, leg: number): readonly IAutoMovieRigJoint[] => [
        {
          id: `hip${leg}`, parent: "trunk", child: `thigh${leg}`, frame: { position: hip, rotation: level },
          motion: { type: "axes", axes: [axis("spread", { x: 0, y: 0, z: 1 }, -40, 40, 0), axis("swing", { x: 1, y: 0, z: 0 }, -80, 80, -rest)] },
        },
        {
          id: `knee${leg}`, parent: `thigh${leg}`, child: `shank${leg}`, frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: level },
          motion: { type: "axes", axes: [axis("bend", { x: 1, y: 0, z: 0 }, 2, 140, 2 * rest)] },
        },
      ]),
      sites: [
        ...hips.map((_: IAutoMovieVector3, leg: number) => ({
          id: `foot${leg}`, material: "rubber", surface: { type: "point" as const }, holds: OPEN,
          on: { type: "link" as const, id: `shank${leg}`, frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: turnedBy("z", 180) } },
        })),
        ...[1, -1].map((side: number, index: number) => ({
          id: `flank${index}`, material: "rubber", surface: { type: "point" as const }, holds: OPEN,
          on: { type: "link" as const, id: "trunk", frame: { position: { x: 0.1 * side, y: 0.06, z: 0 }, rotation: turnedBy("z", -90 * side) } },
        })),
      ],
    },
  };
}
