import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigSite,
  IAutoMovieStagingBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LEVEL } from "../../statement/LEVEL";
import { ORIGIN } from "../../statement/ORIGIN";

/** An outstretched arm with two articulated digits and an oblique site on the palm. */
export function playingArm(translates: boolean, missing = false): IAutoMovieStagingBody {
  const rotate = (id: string, direction: IAutoMovieVector3): IAutoMovieRigAxis =>
    ({ id, direction, motion: "turn", range: { least: -180, most: 180 }, rest: 0 });
  const x: IAutoMovieRigAxis = rotate("x", { x: 1, y: 0, z: 0 });
  const y: IAutoMovieRigAxis = rotate("y", { x: 0, y: 1, z: 0 });
  const z: IAutoMovieRigAxis = rotate("z", { x: 0, y: 0, z: 1 });
  const joint = (
    child: string,
    parent: string,
    position: IAutoMovieVector3,
    axes: readonly IAutoMovieRigAxis[],
  ): IAutoMovieRigJoint =>
    ({ id: child, child, parent, frame: { position, rotation: LEVEL }, motion: { type: "axes", axes } });
  const joints: readonly IAutoMovieRigJoint[] = [
    joint("hips", "platform", { x: 0, y: 0.95, z: 0 }, translates ? [
      { id: "across", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 },
    ] : []),
    joint("rightUpperArm", "hips", { x: -0.18, y: 0.45, z: 0 }, [y, z, x]),
    joint("rightLowerArm", "rightUpperArm", { x: -0.28, y: 0, z: 0 }, [y]),
    joint("rightHand", "rightLowerArm", { x: -0.26, y: 0, z: 0 }, [y, z, x]),
    joint("rightIndexProximal", "rightHand", { x: -0.07, y: 0, z: 0 }, [y, z]),
    joint("rightIndexIntermediate", "rightIndexProximal", { x: -0.03, y: 0, z: 0 }, [z]),
    joint("rightIndexDistal", "rightIndexIntermediate", { x: -0.02, y: 0, z: 0 }, [z]),
    joint("rightMiddleProximal", "rightHand", { x: -0.075, y: 0, z: -0.02 }, [y, z]),
    joint("rightMiddleIntermediate", "rightMiddleProximal", { x: -0.035, y: 0, z: 0 }, [z]),
    joint("rightMiddleDistal", "rightMiddleIntermediate", { x: -0.025, y: 0, z: 0 }, [z]),
  ];
  const tip = (id: string, link: string, position: IAutoMovieVector3): IAutoMovieRigSite => ({
    id, surface: { type: "point" }, on: { type: "link", id: link, frame: { position, rotation: LEVEL } },
  });
  return {
    id: "a", fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig", id: "score-arm", joints,
      links: ["platform", ...joints.map(({ child }) => child)].map((id) => ({ id, mass: null, solids: [] })),
      sites: [
        ...missing ? [] : [tip("indexTipRight", "rightIndexDistal", { x: -0.02, y: 0, z: 0 })],
        tip("middleTipRight", "rightMiddleDistal", { x: -0.02, y: 0, z: 0 }),
        tip("thumbTipRight", "rightHand", { x: -0.06, y: 0, z: 0.08 }),
      ],
    },
  };
}
