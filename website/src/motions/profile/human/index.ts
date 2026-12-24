import { SceneBuild, type IPlaygroundComposition } from "@automovie/gallery";
import type { IAutoMovieMotionHumanFasten } from "@automovie/interface";

import { care } from "./care";
import { combat } from "./combat";
import { music } from "./music";
import { office } from "./office";
import { social } from "./social";
import { tasks } from "./tasks";
import { tools } from "./tools";
import { wardrobe } from "./wardrobe";
import { pose, type HumanCases, type IProfileHumanPlan } from "./stage";

export type { IProfileHumanPlan } from "./stage";

const { act, object, person }: typeof SceneBuild = SceneBuild;

/** Profile the packed gallery track where the entry and every object serialize. */
export function profileHumanFixtures(): ReadonlyMap<string, IPlaygroundComposition> {
  const cases: Map<string, IPlaygroundComposition> = new Map();
  function add(action: SceneBuild.Action, objects: IPlaygroundComposition.IObject[] = [], entry: SceneBuild.Action[] = []): void {
    cases.set(action.name, {
      version: 3, seed: action.name, objects, mutuals: [],
      performers: [person("a", "m1", 0, 0, 0, [...entry, action])],
    });
  }
  add(act("presentHand", {
    side: "left",
    hold: 2,
    approach: 0.4,
    recover: 0.4,
    target: { type: "world", transform: pose(0.18, 1.05, 0.45) },
  }));
  add(act("tipHat", {
    prop: "hat",
    hand: "right",
    approach: 0.4,
    recover: 0.4,
    brim: "hold",
    lifted: { type: "world", transform: pose(0, 1.85, 0.12) },
    seat: { type: "world", transform: pose(0, 1.78, 0) },
    lift: 0.35,
    lower: 0.35,
  }), [{
    ...object("hat", "createHat", undefined, 0, 0, 0, 0, {
      style: "brimHat", width: 0.333, depth: 0.188, height: 0.105, thickness: 0.004, mass: 0.12,
    }),
    worn: {
      subject: "a", bone: "head", offset: pose(0, 0, 0),
      contact: { site: "wear", region: "crown" },
    },
  }]);
  add(act("swipeTouchscreen", {
    prop: "phone", screen: "screen", from: -0.25, to: 0.25, hand: "right", duration: 0.4, approach: 0.8, withdraw: 0.6,
  }), [{ ...object("phone", "createPhone", undefined, -0.24, 0.35, 180, 1.02), fixed: true }]);
  add(act("pour", {
    source: "jug", target: "cup", hand: "right", tilt: 42, gap: 0.08,
    timing: { approach: 1.5, tip: 0.75, flow: 1, right: 0.75, retreat: 1.5 },
    sourceMl: 250, targetMl: 0, capacityMl: 200, transferMl: 100,
  }), [
    object("jug", "createPourVessel", "pitcher", -0.26, 0.39, 0, 0.92),
    { ...object("cup", "createPourVessel", "cup", -0.14, 0.48, 0, 0.92), fixed: true },
  ], [act("pickUp", { prop: "jug", handle: "handle", hand: "right", lift: 0 })]);
  add(act("leanOn", {
    effector: { type: "back" }, angle: 8, approach: 0.75, hold: 1.25, recovery: 1,
    target: { type: "world", transform: {
      position: { x: 0, y: 1.37, z: -0.2 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    } },
  }));
  const zipper: IAutoMovieMotionHumanFasten = {
    duration: 3,
    fastener: {
      type: "zip", articulation: "zipper",
      pull: [
        { type: "site", entity: "pouch", site: "thumb" },
        { type: "site", entity: "pouch", site: "index" },
      ],
    },
  };
  const pouch: IPlaygroundComposition.IObject = {
    ...object("pouch", "createZipperPouch", undefined, -0.16, 0.34, 0, SceneBuild.COUNTER_TOP),
    fixed: true,
  };
  add(act("fasten", { ...zipper, recover: 0.45 }), [pouch]);
  add(act("workUnderCar", {
    side: "right", target: {
      type: "world",
      transform: { position: { x: -0.21, y: 0.48, z: -1.24 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
    },
    approachSeconds: 0.8, holdSeconds: 0.3, withdrawSeconds: 0.8,
  }), [], [act("lieDown", {
    kind: "supine", lead: "right", side: "right", from: "standing", kneel: 1.2, stage: 1.2, hold: 0.25,
  })]);
  add(act("cprReach", {
    leftPalm: { type: "world", transform: pose(0.16, 0.53, 0.32) },
    rightPalm: { type: "world", transform: pose(-0.16, 0.53, 0.32) },
    reachSeconds: 0.65, holdSeconds: 0.3,
  }), [], [act("kneel", {
    kind: "both",
    knee: "right",
    hold: 0.3,
    rise: false,
    step: 0.5,
    lower: 0.7,
    settle: 0.4,
    hands: 0.5,
    posture: "entered",
  })]);
  return cases;
}

/** Profile actual SDK plans that start with a grip or a custom prop rig. */
export function profileHumanPlans(): ReadonlyMap<string, IProfileHumanPlan> {
  const cases: HumanCases = new Map();
  care(cases);
  combat(cases);
  music(cases);
  office(cases);
  social(cases);
  tasks(cases);
  tools(cases);
  wardrobe(cases);
  return cases;
}
