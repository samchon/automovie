import { AutoMovieMotionAquatic, type AutoMovieMotionPassage } from "@automovie/motions";

import { type ISceneRecipe, START, frame, mark } from "../../catalog/stage";
import { SURFACE, immerse, pool } from "./pool";

/** Arm flexion, elbow flexion, hip flexion, knee flexion and upper arm opening at each phase. */
type Pose = readonly [number, number, number, number, number];
interface IStroke {
  id: string;
  x: number;
  delay: number;
  poses: readonly [Pose, Pose, Pose, Pose];
}

const strokes: readonly IStroke[] = [
  { id: "crawl", x: -2.2, delay: 0.5, poses: [
    [162, 16, 16, 22, 12], [84, 68, -12, 4, 17], [-16, 14, 15, 18, 21], [64, 105, -12, 4, 84],
  ] },
  { id: "breast", x: 0, delay: 0, poses: [
    [158, 8, 0, 6, 8], [120, 43, 27, 86, 62], [68, 106, 42, 111, 43], [128, 26, 21, 36, 15],
  ] },
  { id: "fly", x: 2.2, delay: 0, poses: [
    [160, 11, 24, 27, 19], [83, 58, -14, 7, 48], [-14, 21, 21, 43, 18], [74, 14, -9, 12, 89],
  ] },
];

function swim({ id, x, delay, poses }: IStroke) {
  const limb = (side: "left" | "right", phase: number): AutoMovieMotionPassage.IRepeat.IPart => {
    const key = (share: number, [arm, elbow, hip, knee, open]: Pose) => ({
      share,
      values: [
        { of: side + "UpperArm", axis: "x", value: arm },
        { of: side + "LowerArm", axis: "flexion", value: elbow },
        { of: side + "UpperLeg", axis: "flexion", value: hip },
        { of: side + "LowerLeg", axis: "flexion", value: knee },
        { of: side + "UpperArm", axis: "y", value: side === "left" ? -open : open },
      ],
    } as const);
    return {
      id: side, phase, contacts: [], positions: [],
      joints: [{
        body: id, pace: { type: "eased" }, ramp: 0.25,
        keys: [key(0, poses[0]), key(0.25, poses[1]), key(0.5, poses[2]), key(0.75, poses[3]), key(1, poses[0])],
      }],
    };
  };
  const quarter = Math.sqrt(0.5);
  return AutoMovieMotionAquatic.swim({
    id: id + "Stroke", from: START,
    strokes: { parts: [limb("left", 0), limb("right", delay)], count: 3, period: { least: 1.7, most: 1.7 } },
    carrier: {
      pace: { type: "eased" },
      course: {
        type: "points", frame: frame(id), in: SURFACE,
        points: [{ place: { x, y: -0.14, z: -2 } }, { place: { x, y: -0.12, z: 2 } }],
        attitude: { type: "keyed", keys: [{ at: START, rotation: { x: quarter, y: 0, z: 0, w: quarter } }] },
      },
    },
  });
}

export function recipe(seed: number): ISceneRecipe {
  return {
    floorY: -2.8,
    actors: strokes.map(({ id, x }) => ({ id, x, z: -2, y: -1.08, facing: 0 })),
    props: pool(seed),
    statements: [immerse(strokes.map(({ id }) => id)), ...strokes.map(swim),
      { type: "instant", id: "cycle", bounds: [{ after: START, least: 1.7, most: 1.7 }] }],
    end: mark("crawlStroke/end"),
    events: [
      { id: "crawlStroke/begin", label: "Reach forward" },
      { id: "cycle", label: "First cycle" },
      { id: "breastStroke/end", label: "Symmetric strokes finish" },
      { id: "crawlStroke/end", label: "Crawl recovery" },
    ],
    checks: ["Compare alternating and simultaneous arm recovery.", "Inspect the hips and hands against the waterline."],
    camera: { eye: { x: 1.4, y: 7.5, z: 3.25 }, target: { x: 0, y: 0, z: 0 } },
  };
}
