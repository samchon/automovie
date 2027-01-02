import { AutoMovieArchetypeHurdle, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieMotionPosture } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, LEG_CHAINS, START, mark, place } from "../catalog/stage";

const JUMP_DURATION: number = 2.59;
const JUMP_TRAVEL: number = 1.08;

const BOTH_PLANTED_START = [
  { chain: "leftUpperLeg", site: "leftSole", mode: "plant" as const },
  { chain: "rightUpperLeg", site: "rightSole", mode: "plant" as const },
] as const;

const BOTH_PLANTED_LAND = [
  { chain: "leftUpperLeg", site: "leftSole", mode: "plant" as const, progress: 1 },
  { chain: "rightUpperLeg", site: "rightSole", mode: "plant" as const, progress: 1 },
] as const;

const UPRIGHT = [
  { of: "spine", axis: "flexion", value: 0 },
  { of: "chest", axis: "flexion", value: 0 },
  { of: "leftUpperArm", axis: "flexion", value: 0 },
  { of: "rightUpperArm", axis: "flexion", value: 0 },
] as const;

const CROUCHED = [
  { of: "spine", axis: "flexion", value: 18 },
  { of: "chest", axis: "flexion", value: 10 },
  { of: "leftUpperArm", axis: "flexion", value: -35 },
  { of: "rightUpperArm", axis: "flexion", value: -35 },
] as const;

const REACH_UP = [
  { of: "spine", axis: "flexion", value: 4 },
  { of: "chest", axis: "flexion", value: 2 },
  { of: "leftUpperArm", axis: "flexion", value: 45 },
  { of: "rightUpperArm", axis: "flexion", value: 45 },
] as const;

export function jump(): ISceneRecipe {
  return {
    actors: [{ id: "jumper", x: 0, z: -0.54, facing: 0 }],
    props: [{
      model: AutoMovieArchetypePart.model(
        "bar",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeHurdle.part({
            height: 0.2,
            width: 1.15,
            railHeight: 0.06,
            barHeight: 0.04,
            barKg: 0.3,
            massKg: 10,
            footLength: 0.6,
            postThickness: 0.03,
            barDepth: 0.02,
          }),
        ),
      ),
      fixed: true, start: place(0, 0, 0),
    }],
    statements: [
      AutoMovieMotionPosture.phase({
        id: "leap",
        body: "jumper",
        from: START,
        support: FLOOR,
        duration: JUMP_DURATION,
        travel: JUMP_TRAVEL,
        chains: LEG_CHAINS,
        repeat: {
          count: 1,
          cycle: [
            {
              weight: 1,
              advance: 1,
              keys: [
                {
                  name: "still",
                  phase: 0.38 / JUMP_DURATION,
                  root: { progress: 0, offset: { y: 0, z: 0 } },
                  channels: UPRIGHT,
                  targets: BOTH_PLANTED_START,
                },
                {
                  name: "low",
                  phase: 0.96 / JUMP_DURATION,
                  root: { progress: 0, offset: { y: -0.24, z: -0.06 } },
                  channels: CROUCHED,
                  targets: BOTH_PLANTED_START,
                },
                {
                  name: "takeoff",
                  phase: 1.23 / JUMP_DURATION,
                  root: { progress: 0.08, offset: { y: 0.04, z: 0 } },
                  channels: REACH_UP,
                  targets: BOTH_PLANTED_START,
                },
                {
                  name: "air",
                  phase: 1.51 / JUMP_DURATION,
                  root: { progress: 0.5, offset: { y: 0.34, z: 0 } },
                  channels: REACH_UP,
                  targets: [
                    { chain: "leftUpperLeg", site: "leftSole", mode: "swing", progress: 0.5, lift: 0.36 },
                    { chain: "rightUpperLeg", site: "rightSole", mode: "swing", progress: 0.5, lift: 0.36 },
                  ],
                },
                {
                  name: "land",
                  phase: 1.79 / JUMP_DURATION,
                  root: { progress: 0.96, offset: { y: -0.04, z: 0 } },
                  channels: UPRIGHT,
                  targets: BOTH_PLANTED_LAND,
                },
                {
                  name: "absorbed",
                  phase: 2.09 / JUMP_DURATION,
                  root: { progress: 1, offset: { y: -0.22, z: -0.04 } },
                  channels: CROUCHED,
                  targets: BOTH_PLANTED_LAND,
                },
                {
                  name: "stood",
                  phase: 1,
                  root: { progress: 1, offset: { y: 0, z: 0 } },
                  channels: UPRIGHT,
                  targets: BOTH_PLANTED_LAND,
                },
              ],
            },
          ],
        },
      }),
    ],
    end: mark("leap/stood", 0.45),
    camera: { eye: { x: 3.9, y: 1.15, z: 1 }, target: { x: 0, y: 1.03, z: 0 } },
  };
}
