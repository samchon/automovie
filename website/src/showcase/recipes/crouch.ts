import { AutoMovieMotionPosture } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, LEG_CHAINS, START, mark } from "../catalog/stage";

const CROUCH_DURATION: number = 3.5;

const BOTH_PLANTED = [
  { chain: "leftUpperLeg", site: "leftSole", mode: "plant" as const },
  { chain: "rightUpperLeg", site: "rightSole", mode: "plant" as const },
] as const;

const UPRIGHT = [
  { of: "spine", axis: "flexion", value: 0 },
  { of: "chest", axis: "flexion", value: 0 },
] as const;

const DEEP_CROUCH = [
  { of: "spine", axis: "flexion", value: 22 },
  { of: "chest", axis: "flexion", value: 12 },
] as const;

export function crouch(): ISceneRecipe {
  return {
    actors: [{ id: "scout", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionPosture.phase({
        id: "dip",
        body: "scout",
        from: START,
        support: FLOOR,
        duration: CROUCH_DURATION,
        chains: LEG_CHAINS,
        repeat: {
          count: 1,
          cycle: [
            {
              weight: 1,
              keys: [
                {
                  name: "still",
                  phase: 0.3 / CROUCH_DURATION,
                  root: { offset: { y: 0, z: 0 } },
                  channels: UPRIGHT,
                  targets: BOTH_PLANTED,
                },
                {
                  name: "lowest",
                  phase: 1.55 / CROUCH_DURATION,
                  root: { offset: { y: -0.45, z: -0.08 } },
                  channels: DEEP_CROUCH,
                  targets: BOTH_PLANTED,
                },
                {
                  name: "kept",
                  phase: 2.4 / CROUCH_DURATION,
                  root: { offset: { y: -0.45, z: -0.08 } },
                  channels: DEEP_CROUCH,
                  targets: BOTH_PLANTED,
                },
                {
                  name: "stood",
                  phase: 1,
                  root: { offset: { y: 0, z: 0 } },
                  channels: UPRIGHT,
                  targets: BOTH_PLANTED,
                },
              ],
            },
          ],
        },
      }),
    ],
    end: mark("dip/end", 0.35),
    camera: { eye: { x: 2.7, y: 1, z: 1.55 }, target: { x: 0, y: 0.85, z: 0 } },
  };
}
