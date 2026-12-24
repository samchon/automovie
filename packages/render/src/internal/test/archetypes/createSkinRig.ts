import { AutoMovieGeometryDefaultJointAxes } from "@automovie/geometry";
import type { IAutoMovieRigJoint, IAutoMovieSkinRig } from "@automovie/interface";

/**
 * A rig of twelve links with offsets in metres and joints that turn without a range. It is no
 * measured body: one arm has a hand and one leg is missing.
 */
export function createSkinRig(): IAutoMovieSkinRig {
  const joints: readonly IAutoMovieRigJoint[] = [
    joint("spine", "hips", 0, 0.2),
    joint("chest", "spine", 0, 0.2),
    joint("neck", "chest", 0, 0.2),
    joint("head", "neck", 0, 0.1),
    joint("leftUpperArm", "chest", 0.2, 0),
    joint("leftLowerArm", "leftUpperArm", 0.3, 0),
    joint("leftHand", "leftLowerArm", 0.25, 0),
    joint("rightUpperArm", "chest", -0.2, 0),
    joint("rightLowerArm", "rightUpperArm", -0.3, 0),
    joint("leftUpperLeg", "hips", 0.1, -0.1),
    joint("leftLowerLeg", "leftUpperLeg", 0, -0.4),
  ];
  return {
    rig: {
      type: "rig", id: "rig-1", location: { file: "rigs.ts", line: 1, column: 1 }, joints,
      links: ["hips", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })),
    },
    root: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

function joint(child: string, parent: string, x: number, y: number): IAutoMovieRigJoint {
  const { flexion, abduction, twist } = AutoMovieGeometryDefaultJointAxes;
  return {
    id: child, parent, child, frame: { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { type: "axes", axes: Object.entries({ flexion, abduction, twist }).map(([id, direction]) =>
      ({ id, motion: "turn", direction, range: null, rest: 0 }) as const) },
  };
}
