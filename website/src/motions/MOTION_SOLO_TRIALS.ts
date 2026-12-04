import type {
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "../scenes/data/SceneBuild";

const { act }: typeof SceneBuild = SceneBuild;

/** Actions that can open on the empty stage with their published defaults. */
const defaults: readonly IPlaygroundComposition.IAction[] = [
  act("airQuotes"),
  act("backstroke"),
  act("breaststroke"),
  act("comeHere"),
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
  act("floating"),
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
  act("halt"),
  act("handsUp"),
  act("karatePunches"),
  act("okSign"),
  act("palmsTogether"),
  { name: "roll", params: {} satisfies IAutoMovieMotionHumanRoll.IParams },
  act("shakeFist"),
  act("sprintStart"),
  act("thumbsDown"),
  act("thumbsUp"),
  act("treadWater"),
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

/** Standalone demonstrations with explicitly staged targets or entry poses. */
export const MOTION_SOLO_TRIALS: ReadonlyMap<
  string,
  readonly IPlaygroundComposition.IAction[]
> = new Map([
  ["crabWalk", [act("crabWalk", { to: { x: 0, y: 0, z: 0.5 } })]],
  ["getUp", [act("lieDown", { kind: "prone", hold: 0.25 }), act("getUp")]],
  ["rearUppercut", [act("rearUppercut", { at: { kind: "none" } })]],
]);
