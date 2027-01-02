import { AutoMovieMotionPosture } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, LEG_CHAINS, START, mark } from "../catalog/stage";

const BOW_DURATION: number = 3.55;

const BOTH_PLANTED = [
  { chain: "leftUpperLeg", site: "leftSole", mode: "plant" as const },
  { chain: "rightUpperLeg", site: "rightSole", mode: "plant" as const },
] as const;

const UPRIGHT_TRUNK = [
  { of: "spine", axis: "flexion", value: 0 },
  { of: "chest", axis: "flexion", value: 0 },
  { of: "head", axis: "flexion", value: 0 },
] as const;

const BOWED_TRUNK = [
  { of: "spine", axis: "flexion", value: 20 },
  { of: "chest", axis: "flexion", value: 15 },
  { of: "head", axis: "flexion", value: 5 },
] as const;

export function bow(): ISceneRecipe {
  return {
    actors: [{ id: "host", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionPosture.phase({
        id: "bow",
        body: "host",
        from: START,
        support: FLOOR,
        duration: BOW_DURATION,
        chains: LEG_CHAINS,
        repeat: {
          count: 1,
          cycle: [
            {
              weight: 1,
              keys: [
                {
                  name: "still",
                  phase: 0.45 / BOW_DURATION,
                  root: { offset: { y: 0, z: 0 } },
                  channels: UPRIGHT_TRUNK,
                  targets: BOTH_PLANTED,
                },
                {
                  name: "low",
                  phase: 1.5 / BOW_DURATION,
                  root: { offset: { y: -0.02, z: -0.08 } },
                  channels: BOWED_TRUNK,
                  targets: BOTH_PLANTED,
                },
                {
                  name: "left",
                  phase: 2.4 / BOW_DURATION,
                  root: { offset: { y: -0.02, z: -0.08 } },
                  channels: BOWED_TRUNK,
                  targets: BOTH_PLANTED,
                },
                {
                  name: "risen",
                  phase: 1,
                  root: { offset: { y: 0, z: 0 } },
                  channels: UPRIGHT_TRUNK,
                  targets: BOTH_PLANTED,
                },
              ],
            },
          ],
        },
      }),
    ],
    end: mark("bow/end", 0.4),
    camera: { eye: { x: 2.65, y: 1.1, z: 1.2 }, target: { x: 0, y: 0.9, z: 0.15 } },
  };
}
