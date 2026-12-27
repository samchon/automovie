import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRigAxis, IAutoMovieRigJoint, IAutoMovieRigLink, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { rotatedBy } from "./rotatedBy";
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
 * @param props.sole Half the width and half the length of a flat sole, metres, which an ankle keeps
 *   on the ground. Its middle is the site of the foot. Absent, each leg ends in a point.
 * @param props.isSlender Whether the mass of the trunk stands upright, 0.08 m around its axis as in a person of this height,
 *   and not along Z, 0.2 m around it.
 */
export function placeWalker(props: {
  readonly id: string; readonly legs: number; readonly height: number; readonly speed: number; readonly x?: number; readonly sole?: { readonly x: number; readonly z: number };
  readonly isSlender?: boolean;
}): IAutoMovieStagingBody {
  const { id, legs, height, speed, x = 0, sole, isSlender = false } = props;
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const axis = (name: string, direction: IAutoMovieVector3, least: number, most: number, rest: number): IAutoMovieRigAxis =>
    ({ id: name, motion: "turn", direction, range: { least, most }, rest, speed: 1080, acceleration: 10800 });
  const bar = (name: string): IAutoMovieRigLink => ({
    id: name, mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } },
    solids: [{ kind: "capsule", id: `${name}Hull`, material: "rubber", radius: 0.015, halfLength: 0.12, transform: { position: { x: 0, y: -0.15, z: 0 }, rotation: level } }],
  });
  const hips: readonly IAutoMovieVector3[] = walkerHips(legs);
  const rest: number = (AutoMovieGeometryMath.acos(height / 0.6) * 180) / Math.PI;
  return {
    id,
    start: {
      in: { type: "world" }, place: { position: { x, y: height, z: 0 }, rotation: level }, velocity: { linear: { x: 0, y: 0, z: speed } },
      values: hips.flatMap((_: IAutoMovieVector3, leg: number) => [{ of: `hip${leg}`, axis: "swing", value: -rest }, { of: `knee${leg}`, value: 2 * rest }, ...(sole ? [{ of: `ankle${leg}`, axis: "bend", value: -rest }] : [])]),
    },
    rig: {
      type: "rig", id,
      materials: [{ id: "rubber", friction: 1, restitution: 0, compliance: 0, damping: 0 }],
      links: [
        {
          id: "trunk", mass: { mass: 20, centre: { x: 0, y: 0, z: 0 }, moments: isSlender ? { x: 0.6, y: 0.12, z: 0.6 } : { x: 0.6, y: 0.8, z: 0.3 }, products: { x: 0, y: 0, z: 0 } },
          solids: [{ kind: "box", id: "trunkHull", material: "rubber", halfExtents: { x: 0.1, y: 0.05, z: 0.3 }, transform: { position: { x: 0, y: 0.06, z: 0 }, rotation: level } }],
        },
        ...hips.flatMap((_: IAutoMovieVector3, leg: number) => [bar(`thigh${leg}`), bar(`shank${leg}`), ...(sole ? [{ ...bar(`sole${leg}`), solids: [] }] : [])]),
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
        ...(sole ? [{
          id: `ankle${leg}`, parent: `shank${leg}`, child: `sole${leg}`, frame: { position: { x: 0, y: -0.3, z: 0 }, rotation: level },
          motion: { type: "axes" as const, axes: [axis("bend", { x: 1, y: 0, z: 0 }, -80, 80, -rest), axis("lean", { x: 0, y: 0, z: 1 }, -40, 40, 0)] },
        }] : []),
      ]),
      sites: [
        ...hips.map((_: IAutoMovieVector3, leg: number) => ({
          id: `foot${leg}`, material: "rubber",
          // A flat sole keeps level and may still turn on the ground.
          ...(sole ? { surface: { type: "patch" as const, outline: [{ x: -sole.x, z: -sole.z }, { x: sole.x, z: -sole.z }, { x: sole.x, z: sole.z }, { x: -sole.x, z: sole.z }] }, holds: { turnY: { type: "open" as const } } } : { surface: { type: "point" as const }, holds: OPEN }),
          on: { type: "link" as const, id: sole ? `sole${leg}` : `shank${leg}`, frame: { position: { x: 0, y: sole ? 0 : -0.3, z: 0 }, rotation: rotatedBy("z", 180) } },
        })),
        ...[1, -1].map((side: number, index: number) => ({
          id: `flank${index}`, material: "rubber", surface: { type: "point" as const }, holds: OPEN,
          on: { type: "link" as const, id: "trunk", frame: { position: { x: 0.1 * side, y: 0.06, z: 0 }, rotation: rotatedBy("z", -90 * side) } },
        })),
      ],
    },
  };
}
