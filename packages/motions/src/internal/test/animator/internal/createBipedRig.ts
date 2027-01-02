import type { IAutoMovieQuaternion, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Pure geometric articulated biped rig for independent animator verification.
 *
 * Standing height puts `hips` at `y = 0.92 m` so `leftSole` and `rightSole` rest at
 * `y = 0 m` in world coordinates. Includes articulated legs (`leftUpperLeg` -> `leftLowerLeg`
 * -> `leftFoot` with `leftSole` patch, plus right partners), torso (`chest` -> `head` with
 * `leftCheek` site), and articulated arms (`leftUpperArm` -> `leftLowerArm` -> `leftHand`
 * with `leftKnuckles` site, plus right partners). Declares zero mass (`mass: null`).
 */
export function createBipedRig(id: string): IAutoMovieRig {
  const soleOutline = [
    { x: -0.045, z: -0.10 },
    { x: 0.045, z: -0.10 },
    { x: 0.045, z: 0.12 },
    { x: -0.045, z: 0.12 },
  ] as const;

  const legLinks = (side: "left" | "right"): IAutoMovieRig["links"] => [
    { id: `${side}UpperLeg`, mass: null, solids: [] },
    { id: `${side}LowerLeg`, mass: null, solids: [] },
    { id: `${side}Foot`, mass: null, solids: [] },
  ];

  const armLinks = (side: "left" | "right"): IAutoMovieRig["links"] => [
    { id: `${side}UpperArm`, mass: null, solids: [] },
    { id: `${side}LowerArm`, mass: null, solids: [] },
    { id: `${side}Hand`, mass: null, solids: [] },
  ];

  const legJoints = (side: "left" | "right"): NonNullable<IAutoMovieRig["joints"]> => {
    const sign: number = side === "left" ? 1 : -1;
    return [
      {
        id: `${side}UpperLeg`,
        parent: "hips",
        child: `${side}UpperLeg`,
        frame: { position: { x: sign * 0.10, y: 0, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -45, most: 120 }, rest: 0 },
            { id: "abduction", motion: "turn", direction: { x: 0, y: 0, z: sign }, range: { least: -35, most: 55 }, rest: 0 },
            { id: "twist", motion: "turn", direction: { x: 0, y: sign, z: 0 }, range: { least: -45, most: 45 }, rest: 0 },
          ],
        },
      },
      {
        id: `${side}LowerLeg`,
        parent: `${side}UpperLeg`,
        child: `${side}LowerLeg`,
        frame: { position: { x: 0, y: -0.44, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 140 }, rest: 0 },
          ],
        },
      },
      {
        id: `${side}Foot`,
        parent: `${side}LowerLeg`,
        child: `${side}Foot`,
        frame: { position: { x: 0, y: -0.42, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -55, most: 45 }, rest: 0 },
            { id: "roll", motion: "turn", direction: { x: 0, y: 0, z: sign }, range: { least: -35, most: 35 }, rest: 0 },
            { id: "twist", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -30, most: 30 }, rest: 0 },
          ],
        },
      },
    ];
  };

  const armJoints = (side: "left" | "right"): NonNullable<IAutoMovieRig["joints"]> => {
    const sign: number = side === "left" ? 1 : -1;
    return [
      {
        id: `${side}UpperArm`,
        parent: "chest",
        child: `${side}UpperArm`,
        frame: { position: { x: sign * 0.18, y: 0.18, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -60, most: 175 }, rest: 0 },
            { id: "abduction", motion: "turn", direction: { x: 0, y: 0, z: sign }, range: { least: -45, most: 165 }, rest: 0 },
            { id: "twist", motion: "turn", direction: { x: 0, y: sign, z: 0 }, range: { least: -85, most: 85 }, rest: 0 },
          ],
        },
      },
      {
        id: `${side}LowerArm`,
        parent: `${side}UpperArm`,
        child: `${side}LowerArm`,
        frame: { position: { x: 0, y: -0.30, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: 0, most: 145 }, rest: 0 },
          ],
        },
      },
      {
        id: `${side}Hand`,
        parent: `${side}LowerArm`,
        child: `${side}Hand`,
        frame: { position: { x: 0, y: -0.27, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: -1, y: 0, z: 0 }, range: { least: -70, most: 70 }, rest: 0 },
            { id: "roll", motion: "turn", direction: { x: 0, y: 0, z: sign }, range: { least: -35, most: 35 }, rest: 0 },
          ],
        },
      },
    ];
  };

  return {
    type: "rig",
    id,
    links: [
      { id: "hips", mass: null, solids: [] },
      ...legLinks("left"),
      ...legLinks("right"),
      { id: "chest", mass: null, solids: [] },
      { id: "head", mass: null, solids: [] },
      ...armLinks("left"),
      ...armLinks("right"),
    ],
    joints: [
      ...legJoints("left"),
      ...legJoints("right"),
      {
        id: "chest",
        parent: "hips",
        child: "chest",
        frame: { position: { x: 0, y: 0.28, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -30, most: 45 }, rest: 0 },
            { id: "twist", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 45 }, rest: 0 },
            { id: "lean", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -30, most: 30 }, rest: 0 },
          ],
        },
      },
      {
        id: "head",
        parent: "chest",
        child: "head",
        frame: { position: { x: 0, y: 0.28, z: 0 }, rotation: IDENTITY },
        motion: {
          type: "axes",
          axes: [
            { id: "nod", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -40, most: 45 }, rest: 0 },
            { id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -75, most: 75 }, rest: 0 },
            { id: "tilt", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -35, most: 35 }, rest: 0 },
          ],
        },
      },
      ...armJoints("left"),
      ...armJoints("right"),
    ],
    sites: [
      {
        id: "leftSole",
        on: { type: "link", id: "leftFoot", frame: { position: { x: 0, y: -0.06, z: 0.02 }, rotation: IDENTITY } },
        surface: { type: "patch", outline: soleOutline },
      },
      {
        id: "rightSole",
        on: { type: "link", id: "rightFoot", frame: { position: { x: 0, y: -0.06, z: 0.02 }, rotation: IDENTITY } },
        surface: { type: "patch", outline: soleOutline },
      },
      {
        id: "leftKnuckles",
        on: { type: "link", id: "leftHand", frame: { position: { x: 0, y: -0.08, z: 0 }, rotation: IDENTITY } },
        surface: { type: "point" },
      },
      {
        id: "rightKnuckles",
        on: { type: "link", id: "rightHand", frame: { position: { x: 0, y: -0.08, z: 0 }, rotation: IDENTITY } },
        surface: { type: "point" },
      },
      {
        id: "leftCheek",
        on: { type: "link", id: "head", frame: { position: { x: 0.075, y: 0.08, z: 0.085 }, rotation: IDENTITY } },
        surface: { type: "point" },
      },
      {
        id: "hipsOrigin",
        on: { type: "link", id: "hips", frame: { position: ZERO, rotation: IDENTITY } },
        surface: { type: "point" },
      },
    ],
  };
}
