import { AutoMovieMotionAquatic, AutoMovieMotionPassage } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark } from "../../catalog/stage";
import { SURFACE, immerse, pool } from "./pool";

export function recipe(seed: number): ISceneRecipe {
  const limb = (side: "left" | "right", phase: number): AutoMovieMotionAquatic.ITreadWater.ILimb => ({
    id: side, phase, joints: [
      { of: side + "UpperLeg", axis: "flexion", sign: 1, curve: AutoMovieMotionAquatic.KICK.hipFlexion },
      { of: side + "UpperLeg", axis: "abduction", sign: 1, curve: AutoMovieMotionAquatic.KICK.hipAbduction },
      { of: side + "LowerLeg", axis: "flexion", sign: 1, curve: AutoMovieMotionAquatic.KICK.kneeFlexion },
      { of: side + "UpperArm", axis: "y", sign: side === "left" ? -1 : 1, curve: AutoMovieMotionAquatic.SCULL.shoulderAbduction },
      { of: side + "UpperArm", axis: "twist", sign: 1, curve: AutoMovieMotionAquatic.SCULL.shoulderTwist },
      { of: side + "LowerArm", axis: "flexion", sign: 1, curve: AutoMovieMotionAquatic.SCULL.elbowFlexion },
    ],
  });
  const spread = { distance: 0.03, angle: 4 };
  const recline = (name: string, arrives: number, leans: number, y: number): AutoMovieMotionPassage.ICourse.IBeat => ({
    ...FREE, name, arrives, sets: null, turns: null,
    root: { frame: frame("swimmer"), in: SURFACE, place: { x: 0, y, z: 0 }, leans, spread },
    named: [{ frame: frame("swimmer", "mouth"), in: SURFACE, place: { y: 0.06 }, spread }],
  });
  return {
    floorY: -2.8,
    actors: [{ id: "swimmer", x: 0, y: -1.53, z: 0, facing: 0 }],
    props: pool(seed),
    statements: [
      immerse(["swimmer"]),
      AutoMovieMotionAquatic.treadWater({
        id: "scull", from: START, body: "swimmer", period: 1.34, cycles: 3, ramp: 0.25,
        limbs: [limb("left", 0), limb("right", 0.5)],
        stays: { frame: frame("swimmer", "mouth"), in: SURFACE, place: { x: 0, y: 0.09, z: 0 }, spread },
      }),
      AutoMovieMotionPassage.course({
        id: "float", from: mark("scull/end"), balanced: [], contacts: [],
        beats: [recline("tilt", 0.87, -46, -0.38), recline("supine", 0.95, -90, -0.1), recline("rest", 1.6, -90, -0.1)],
      }),
    ],
    end: mark("float/rest"),
    events: [
      { id: "scull/begin", label: "Tread upright" },
      { id: "float/tilt", label: "Lean back" },
      { id: "float/supine", label: "Face up" },
      { id: "float/rest", label: "Still float" },
    ],
    checks: ["Check mouth clearance at the waterline.", "Inspect the submerged kick and the release into floating."],
    camera: { eye: { x: 3.2, y: 0.64, z: 1.32 }, target: { x: 0, y: -0.48, z: 0 } },
  };
}
