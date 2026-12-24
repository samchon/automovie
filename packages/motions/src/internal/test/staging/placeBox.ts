import type { IAutoMovieRigSite, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { STAGE_LOCATION } from "./STAGE_LOCATION";
import { turnedBy } from "../../statement/turnedBy";

/**
 * An even box with the sites `top`, `bottom` and `middle`.
 *
 * Its moments of inertia are those of a full box.
 *
 * @param props.mass Kilograms, or `null` for a box that never moves.
 */
export function placeBox(props: {
  readonly id: string;
  readonly half: IAutoMovieVector3;
  readonly mass: number | null;
  readonly at: IAutoMovieVector3;
  readonly velocity?: IAutoMovieVector3;
}): IAutoMovieStagingBody {
  const { id, half, mass, at, velocity } = props;
  const share: number = (mass ?? 0) / 3;
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const face = (site: string, y: number): IAutoMovieRigSite => ({
    id: site, material: "wood",
    on: { type: "link", id: "box", frame: { position: { x: 0, y, z: 0 }, rotation: y < 0 ? turnedBy("z", 180) : level } },
    surface: { type: "patch", outline: [{ x: -half.x, z: -half.z }, { x: half.x, z: -half.z }, { x: half.x, z: half.z }, { x: -half.x, z: half.z }] },
  });
  return {
    id, location: STAGE_LOCATION, ...(mass === null ? { fixed: true } : {}),
    start: { in: { type: "world" }, place: { position: at, rotation: level }, ...(velocity === undefined ? {} : { velocity: { linear: velocity } }) },
    rig: {
      type: "rig", id, location: STAGE_LOCATION,
      materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "box",
        mass: mass === null ? null : {
          mass, centre: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 },
          moments: { x: share * (half.y ** 2 + half.z ** 2), y: share * (half.z ** 2 + half.x ** 2), z: share * (half.x ** 2 + half.y ** 2) },
        },
        solids: [{ kind: "box", id: "hull", material: "wood", halfExtents: half, transform: { position: { x: 0, y: 0, z: 0 }, rotation: level } }],
      }],
      sites: [
        face("top", half.y), face("bottom", -half.y),
        { id: "middle", material: "wood", on: { type: "link", id: "box", frame: { position: { x: 0, y: 0, z: 0 }, rotation: level } }, surface: { type: "point" } },
      ],
    },
  };
}
