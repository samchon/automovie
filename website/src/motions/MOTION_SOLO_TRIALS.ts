import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { SceneBuild, workoutBurpee } from "@automovie/gallery";
import type { IPlaygroundComposition } from "@automovie/gallery";

const { act }: typeof SceneBuild = SceneBuild;

/** Actions that can open on the empty stage with their published defaults. */
const defaults: readonly IPlaygroundComposition.IAction[] = [
  act("airQuotes"),
  act("athletics"),
  act("backstroke"),
  act("breaststroke"),
  act("countFive"),
  act("countFour"),
  act("countOne"),
  act("countThree"),
  act("countTwo"),
  act("crossedFingers"),
  {
    name: "dogPaddle",
    params: {} satisfies Omit<IAutoMovieMotionHumanSwim.IParams, "kind">,
  },
  {
    name: "falter",
    params: {} satisfies Omit<IAutoMovieMotionHumanSwim.IParams, "kind">,
  },
  act("fingerSnap"),
  act("frontCrawl"),
  act("gestureBeckon"),
  act("gestureBow"),
  act("gestureCheer"),
  act("gestureChinLift"),
  act("gestureClap"),
  act("gestureNod"),
  act("gesturePalmsUp"),
  act("gestureRubHands"),
  act("gestureStopPalm"),
  act("gestureWave"),
  act("give"),
  act("karatePunches"),
  act("okSign"),
  act("palmsTogether"),
  { name: "roll", params: {} satisfies IAutoMovieMotionHumanRoll.IParams },
  act("shakeFist"),
  act("thumbsDown"),
  act("thumbsUp"),
  act("victorySign"),
];

/** Actions with a default standalone demonstration when unused by a scene. */
export const MOTION_SOLO_DEFAULTS: ReadonlyMap<
  string,
  IPlaygroundComposition.IAction
> = new Map(
  defaults.map((action): [string, IPlaygroundComposition.IAction] => [
    action.name,
    action,
  ]),
);

/** The solo performer starts at the origin facing +Z. */
function floor(z: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: { position: SceneBuild.to(0, z), rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

const immersion: SceneBuild.Action = act("swim", { kind: "treadWater", count: 2, water: 1.1 });
const landing: SceneBuild.Action = act("land", { recover: 0.6 });
const tuck = { apex: 0.7, push: 0.5, depth: 90, shape: "tuck" } as const;

/** Standalone demonstrations with explicitly staged targets or entry poses. */
export const MOTION_SOLO_TRIALS: ReadonlyMap<
  string,
  readonly IPlaygroundComposition.IAction[]
> = new Map([
  ["land", [act("aerialJump", { apex: 0.3, push: 0.672, to: floor(0.5) }), landing]],
  ["floating", [immersion, act("floating", { cycles: 3, water: 1.1 })]],
  ["treadWater", [immersion, act("treadWater", { cycles: 1, water: 1.1 })]],
  ["pnfHamstring", [
    act("lieDown", { kind: "supine", hold: 0 }),
    act("pnfHamstring", {
      side: "right", initial: 70, relaxed: 81,
      raise: 1.2, acquire: 2.5, contract: 6, deepen: 0.8, hold: 1.8, release: 1.4,
    }),
  ]],
  ["seatedHold", [
    act("sitOnFloor", {}),
    act("seatedHold", { rise: 0.45, hold: 0.8, fall: 0.45, yaw: 12, tilt: 6 }),
  ]],
  ["seatedFold", [
    act("sitOnFloor", {}),
    act("seatedFold", { enter: 1.1, hold: 1.5, release: 1.1, bend: [28, 15, 12] }),
  ]],
  ["hurdlerStretch", [
    act("sitOnFloor", {}),
    act("hurdlerStretch", {
      enter: 1.1, hold: 1.5, release: 1.1, side: "right", bend: [22, 12, 10], bent: [38, 18, 116],
    }),
  ]],
  ["crouchWalk", [act("crouchWalk", { target: floor(2), pelvis: -0.05, seconds: 4.5 })]],
  ["burpee", [workoutBurpee(0)]],
  ["frontSalto", [act("frontSalto", { ...tuck, to: floor(1.2) }), landing]],
  ["backSalto", [act("backSalto", { ...tuck, to: floor(-0.7) }), landing]],
  ["salto", [act("salto", { ...tuck, somersaults: -1 }), landing]],
  ["goalkeeperDiveRight", [act("goalkeeperDiveRight", {
    feet: "both", push: 0.21, velocity: { x: -2.65, y: 1.36, z: 0.1 }, friction: 0.55, settle: 0.62,
  })]],
  ["goalkeeperDiveLeft", [act("goalkeeperDiveLeft", {
    feet: "both", push: 0.2, velocity: { x: 2.35, y: 1.2, z: 0.14 }, friction: 0.55, settle: 0.62,
  })]],
  ["slidingTackle", [
    act("run", { to: SceneBuild.to(0, 3), pace: "sprint" }, {
      until: { type: "event", event: "leftHeelStrike1" },
    }),
    act("slidingTackle", {
      feet: "left", side: "right", lean: 0.12, push: 0.14,
      velocity: { x: -0.35, y: 0.4, z: 3.5 }, friction: 0.56, settle: 0.95,
    }),
  ]],
  ["crabWalk", [act("crabWalk", { to: { x: 0, y: 0, z: 0.5 } })]],
  ["getUp", [act("lieDown", { kind: "prone", hold: 0.25 }), act("getUp")]],
  ["rearUppercut", [act("rearUppercut", { at: { kind: "none" } })]],
]);
