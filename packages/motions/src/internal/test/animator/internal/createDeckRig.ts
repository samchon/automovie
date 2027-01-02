import type { IAutoMovieQuaternion, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Pure geometric flat deck / platform rig with a `top` patch site at local `y = 0`.
 *
 * Declares zero mass (`mass: null`) and serves both stationary floors and translating/turning
 * moving platforms.
 */
export function createDeckRig(id: string, halfSize: number = 10): IAutoMovieRig {
  return {
    type: "rig",
    id,
    links: [{ id: "slab", mass: null, solids: [] }],
    sites: [
      {
        id: "top",
        on: { type: "link", id: "slab", frame: { position: ZERO, rotation: IDENTITY } },
        surface: {
          type: "patch",
          outline: [
            { x: -halfSize, z: -halfSize },
            { x: halfSize, z: -halfSize },
            { x: halfSize, z: halfSize },
            { x: -halfSize, z: halfSize },
          ],
        },
      },
    ],
  };
}
