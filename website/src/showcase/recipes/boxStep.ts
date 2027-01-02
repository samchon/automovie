import type { AutoMovieBodySide, IAutoMovieStagingPhasePose } from "@automovie/interface";
import { AutoMovieMotionPosture } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, LEG_CHAINS, START, mark } from "../catalog/stage";

const STEP_LIFT: number = 0.065;

interface IBoxCorner {
  readonly side: AutoMovieBodySide;
  readonly x: number;
  readonly z: number;
}

const CORNERS: readonly [IBoxCorner, ...IBoxCorner[]] = [
  { side: "left", x: 0, z: 0.32 },
  { side: "right", x: -0.28, z: 0.32 },
  { side: "left", x: -0.28, z: 0 },
  { side: "right", x: 0, z: 0 },
  { side: "left", x: 0, z: 0 },
];

function boxBeat(
  prev: { readonly x: number; readonly z: number },
  next: IBoxCorner,
): IAutoMovieStagingPhasePose.IBeat {
  const stance: AutoMovieBodySide = next.side === "left" ? "right" : "left";
  const swingChain: string = `${next.side}UpperLeg`;
  const swingSite: string = `${next.side}Sole`;
  const stanceChain: string = `${stance}UpperLeg`;
  const stanceSite: string = `${stance}Sole`;
  const swayX: number = stance === "left" ? 0.025 : -0.025;
  return {
    weight: 0.6,
    keys: [
      {
        name: "off",
        phase: 0.25,
        root: { offset: { x: prev.x + swayX, y: -0.015, z: prev.z } },
        targets: [
          { chain: stanceChain, site: stanceSite, mode: "plant" },
          { chain: swingChain, site: swingSite, mode: "plant" },
        ],
      },
      {
        name: "mid",
        phase: 0.65,
        root: {
          offset: {
            x: 0.5 * (prev.x + next.x) + swayX,
            y: 0.01,
            z: 0.5 * (prev.z + next.z),
          },
        },
        targets: [
          { chain: stanceChain, site: stanceSite, mode: "plant" },
          { chain: swingChain, site: swingSite, mode: "swing", progress: 0.5, lift: STEP_LIFT },
        ],
      },
      {
        name: "land",
        phase: 1,
        root: { offset: { x: next.x, y: -0.015, z: next.z } },
        targets: [
          { chain: stanceChain, site: stanceSite, mode: "plant" },
          { chain: swingChain, site: swingSite, mode: "plant", offset: { x: next.x, z: next.z } },
        ],
      },
    ],
  };
}

export function boxStep(): ISceneRecipe {
  const [firstBeat, ...restBeats] = CORNERS.map(
    (corner: IBoxCorner, index: number): IAutoMovieStagingPhasePose.IBeat =>
      boxBeat(index === 0 ? { x: 0, z: 0 } : CORNERS[index - 1]!, corner),
  );
  return {
    actors: [{ id: "dancer", x: 0.12, z: -0.15, facing: 0 }],
    statements: [
      AutoMovieMotionPosture.phase({
        id: "box",
        body: "dancer",
        from: START,
        support: FLOOR,
        duration: 3.4,
        chains: LEG_CHAINS,
        repeat: {
          count: CORNERS.length,
          cycle: [firstBeat!, ...restBeats],
        },
        settle: {
          weight: 0.4,
          keys: [
            {
              name: "stood",
              phase: 1,
              root: { offset: { x: 0, y: 0, z: 0 } },
              targets: [
                { chain: "leftUpperLeg", site: "leftSole", mode: "plant" },
                { chain: "rightUpperLeg", site: "rightSole", mode: "plant" },
              ],
            },
          ],
        },
      }),
    ],
    end: mark("box/stood", 0.25),
    camera: { eye: { x: 1.2, y: 2.3, z: 2.8 }, target: { x: 0, y: 0.8, z: 0 } },
  };
}
