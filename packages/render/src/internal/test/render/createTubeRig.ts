import { AutoMovieGeometryDefaultJointAxes } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieSkinRig, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The rig of a tube: the link `hips` at the origin and the link `spine` on it, whose joint
 * `spine` turns by `flexion`, `abduction` and `twist` without a range.
 *
 * @param place Where the spine hangs on the hips.
 * @param rotation How its frame is turned there.
 */
export function createTubeRig(
  place: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
  rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 },
): IAutoMovieSkinRig {
  const { flexion, abduction, twist } = AutoMovieGeometryDefaultJointAxes;
  return {
    rig: {
      type: "rig", id: "tube-rig", location: { file: "rigs.ts", line: 1, column: 1 },
      links: ["hips", "spine"].map((id) => ({ id, mass: null, solids: [] })),
      joints: [{
        id: "spine", parent: "hips", child: "spine", frame: { position: place, rotation },
        motion: { type: "axes", axes: Object.entries({ flexion, abduction, twist }).map(([id, direction]) =>
          ({ id, motion: "turn", direction, range: null, rest: 0 }) as const) },
      }],
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
