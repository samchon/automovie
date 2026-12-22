import { AutoMovieMotionHumanBend, AutoMovieMotionHumanPace } from "@automovie/motions";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanSwim,
} from "@automovie/interface";

import { SceneBuild, workoutBurpee, type IPlaygroundComposition } from "@automovie/gallery";

const { act }: typeof SceneBuild = SceneBuild;

const identityRotation = { x: 0, y: 0, z: 0, w: 1 } as const;
const soloOrigin: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: identityRotation },
};
const soloTransfer = { lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 0.5 } as const;
const guardGlove = { fist: { type: "site" as const, site: "chin" } };
const guardGloves = {
  left: { lead: guardGlove, rear: guardGlove },
  right: { lead: guardGlove, rear: guardGlove },
};

/** Actions that can open on the empty stage with their published defaults. */
const defaults: readonly IPlaygroundComposition.IAction[] = [
  act("airQuotes"),
  act("athletics", {
    front: "left",
    line: soloOrigin,
    frontStep: 0.5,
    rearStep: 0.5,
    raise: 0.6,
    hold: 0.8,
    marks: { trunk: { pitch: 45 }, both: { hip: 95, knee: 105 } },
    set: { trunk: { pitch: 60 }, left: { hip: 90, knee: 90 }, right: { hip: 115, knee: 120 } },
    landmarks: {
      frontHip: [{ bone: "leftUpperLeg" }],
      frontKnee: [{ bone: "leftLowerLeg" }],
      frontAnkle: [{ bone: "leftFoot" }],
      frontShoulder: [{ bone: "leftUpperArm" }],
      rearHip: [{ bone: "rightUpperLeg" }],
      rearKnee: [{ bone: "rightLowerLeg" }],
      rearAnkle: [{ bone: "rightFoot" }],
    },
  }),
  act("backstroke", { count: 2, water: 1.1 }),
  act("breaststroke", { count: 2, water: 1.1 }),
  act("countFive"),
  act("countFour"),
  act("countOne"),
  act("countThree"),
  act("countTwo"),
  act("crossedFingers"),
  {
    name: "dogPaddle",
    params: { count: 3 } satisfies Omit<IAutoMovieMotionHumanSwim.IParams, "kind">,
  },
  {
    name: "falter",
    params: { count: 1 } satisfies Omit<IAutoMovieMotionHumanSwim.IParams, "kind">,
  },
  act("fingerSnap"),
  act("frontCrawl", { count: 2, water: 1.1 }),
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
  act("give", {
    part: "head",
    way: "away",
    rise: 0.25,
    hold: 0.35,
    recover: 0.35,
    yaw: 35,
    roll: 12,
  }),
  act("karatePunches", {
    lead: "left",
    target: { type: "world", transform: { position: { x: 0.12, y: 0, z: 0.45 }, rotation: identityRotation } },
    lift: 0.06,
    shift: 0.35,
    enter: 0.45,
    ready: { posture: { trunk: { pitch: 4 } } },
    exit: 0.5,
    settle: 0.3,
    count: 3,
    extend: 0.15,
    pause: 0.25,
    left: { posture: { trunk: { yaw: -10 } } },
    right: { posture: { trunk: { yaw: 10 } } },
  }),
  act("okSign"),
  act("palmsTogether"),
  act("roll", {
    direction: "forward",
    tuck: {
      trunk: { spine: [30, 0, 0], neck: 25 },
      both: { hip: 110, knee: 125 },
    },
    crouch: 0.8,
    invert: 0.5,
    land: 0.5,
    rise: 1.0,
  }),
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
const seatEntry: SceneBuild.Action = act("seatedTransitionsSit", {
  seat: SceneBuild.seat("chair"),
  descent: 0.9,
  forward: 0.6,
  settle: 0.5,
  hold: 0.5,
});
const seatChair: readonly IPlaygroundComposition.IObject[] = [
  SceneBuild.object("chair", "createSeat", "office", 0, -0.3, 0, 0, {
    mass: 14,
    seatWidth: 0.48,
  }),
];
const tuck = {
  apex: 0.7,
  push: 0.5,
  depth: 90,
  shape: { trunk: { pitch: 35 }, both: { hip: 120, knee: 130, shoulder: 65, elbow: 110 } },
} as const;

/** Stage objects required by standalone trials whose entry uses a fixture. */
export const MOTION_SOLO_TRIAL_OBJECTS: ReadonlyMap<
  string,
  readonly IPlaygroundComposition.IObject[]
> = new Map([
  ["rise", seatChair],
  ["shift", seatChair],
  ["crossAnkleOverKnee", seatChair],
  ["seatedHeelBounce", seatChair],
]);

/** Standalone demonstrations with explicitly staged targets or entry poses. */
export const MOTION_SOLO_TRIALS: ReadonlyMap<
  string,
  readonly IPlaygroundComposition.IAction[]
> = new Map([
  ["rise", [seatEntry, act("rise", { seatOff: 0.9, standing: 2.15, seconds: 2.5 })]],
  ["shift", [seatEntry, act("shift", { by: 0.08, side: "left", seatOff: 0.16, seatContact: 0.71, seconds: 0.9 })]],
  ["crossAnkleOverKnee", [
    act("seatedTransitionsSit", {
      seat: SceneBuild.seat("chair"),
      descent: 0.9,
      forward: 0.6,
      settle: 0.5,
      hold: 0.5,
      posture: { trunk: { pitch: 12 } },
    }),
    act("crossAnkleOverKnee", {
      side: "right",
      knee: { type: "site", site: "kneeLeft" },
      travel: 0.85 * 1.25,
      hold: 1.5,
    }),
  ]],
  ["seatedHeelBounce", [
    seatEntry,
    act("seatedHeelBounce", { side: "left", count: 4, cadence: 3, amplitude: 0.03 }),
  ]],
  ["land", [act("aerialJump", { apex: 0.3, push: 0.672, to: floor(0.5) }), landing]],
  ["floating", [immersion, act("floating", { cycles: 3, water: 1.1 })]],
  ["treadWater", [immersion, act("treadWater", { cycles: 1, water: 1.1 })]],
  ["pnfHamstring", [
    act("lieDown", { ...soloTransfer, kind: "supine", from: "standing", hold: 0 }),
    act("pnfHamstring", {
      side: "right", initial: 70, relaxed: 81,
      raise: 1.2, acquire: 2.5, contract: 6, deepen: 0.8, hold: 1.8, release: 1.4,
    }),
  ]],
  ["seatedHold", [
    act("sitOnFloor", soloTransfer),
    act("seatedHold", { rise: 0.45, hold: 0.8, fall: 0.45, yaw: 12, tilt: 6 }),
  ]],
  ["seatedFold", [
    act("sitOnFloor", soloTransfer),
    act("seatedFold", { enter: 1.1, hold: 1.5, release: 1.1, bend: [28, 15, 12] }),
  ]],
  ["hurdlerStretch", [
    act("sitOnFloor", soloTransfer),
    act("hurdlerStretch", {
      enter: 1.1, hold: 1.5, release: 1.1, side: "right", bend: [22, 12, 10], bent: [38, 18, 116],
    }),
  ]],
  ["crouchWalk", [act("crouchWalk", { target: floor(2), pace: AutoMovieMotionHumanPace.SLOW, pelvis: -0.05, seconds: 4.5 })]],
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
    act("run", { to: SceneBuild.to(0, 3), pace: AutoMovieMotionHumanPace.SPRINT }, {
      until: { type: "event", event: "leftHeelStrike1" },
    }),
    act("slidingTackle", {
      feet: "left", side: "right", lean: 0.12, push: 0.14,
      velocity: { x: -0.35, y: 0.4, z: 3.5 }, friction: 0.56, settle: 0.95,
    }),
  ]],
  ["crabWalk", [act("crabWalk", { to: { x: 0, y: 0, z: 0.5 }, count: 1, lift: 0.04, lower: 1, cycle: 1.2 })]],
  ["getUp", [
    act("lieDown", { kneel: 1.2, stage: 1.2, kind: "prone", from: "standing", hold: 0.25 }),
    act("getUp", {
      lead: "right",
      route: [
        { stage: "sit", seconds: 1.2, posture: { both: { hip: 90, knee: 90 } } },
        { stage: "squat", seconds: 1.2, posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } } },
        { stage: "stood", seconds: 1.2, posture: { trunk: { pitch: 0 } } },
      ],
    }),
  ]],
  ["rearUppercut", [act("rearUppercut", {
    target: { type: "world", transform: { position: { x: 0, y: 1.5, z: 0.55 }, rotation: identityRotation } },
    outcome: { type: "extend" },
    speed: 6,
    through: { x: 0, y: 1, z: 0.2 },
    windup: { target: { type: "world", transform: { position: { x: -0.15, y: 1.0, z: 0.25 }, rotation: identityRotation } } },
    preparation: 0.2,
    delivery: 0.15,
    followSeconds: 0.12,
    recovery: 0.3,
    follow: 0.1,
    body: { type: "entered", props: {} },
    gloves: guardGloves,
    lead: "left",
    bend: AutoMovieMotionHumanBend.arm("right", "hips", 1, 0),
  })]],
]);
