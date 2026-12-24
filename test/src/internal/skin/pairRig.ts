import type {
  IAutoMovieRigAxis,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

/**
 * State a rig of the link `a` at the origin and the link `b` on it, whose joint
 * turns about three axes without a bound.
 *
 * @param frame Where `b` stands in `a` at rest.
 */
export function pairRig(frame: IAutoMovieRigidTransform): IAutoMovieSkinRig {
  return {
    root: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    rig: {
      type: "rig",
      id: "rig",
      links: [
        { id: "a", mass: null, solids: [] },
        { id: "b", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "b",
          parent: "a",
          child: "b",
          frame,
          motion: {
            type: "axes",
            axes: [
              turn("flexion", { x: 1, y: 0, z: 0 }),
              turn("abduction", { x: 0, y: 0, z: 1 }),
              turn("twist", { x: 0, y: 1, z: 0 }),
            ],
          },
        },
      ],
    },
  };
}

function turn(
  id: string,
  direction: IAutoMovieRigAxis["direction"],
): IAutoMovieRigAxis {
  return { id, motion: "turn", direction, range: null, rest: 0 };
}
