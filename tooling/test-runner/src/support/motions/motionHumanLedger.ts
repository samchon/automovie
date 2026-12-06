/** Read the independently authored law rows used by the motion sweeps. */
export function motionHumanLedger(): Promise<motionHumanLedger.ILedger> {
  return Promise.resolve(LEDGER);
}

/** The authored rows and their parameter settings. */
export namespace motionHumanLedger {
  /** The laws covered by the sweep. */
  export interface ILedger {
    laws: readonly ILaw[];
  }

  /** One law and its default and variant rows. */
  export interface ILaw {
    law: string;
    rows: readonly IRow[];
  }

  /** A default or a single parameter setting. */
  export interface IRow {
    row: "default" | `${string}=${string}`;
  }
}

const PARAMETERS: Readonly<Record<string, IMotionHumanLawParameters>> = {
  stand: {},
  walk: { pace: ["slow", "normal", "fast"] },
  run: { pace: ["jog", "run", "sprint"] },
  jump: {},
  approach: {
    at: ["intimate", "faceToFace", "personal", "social", "handing"],
    from: ["front", "left", "right", "behind"],
  },
  look: { recruit: ["auto", "eyes", "head", "trunk"], cue: ["seen", "signal"] },
  gesture: {
    kind: [
      "wave",
      "raiseHand",
      "cheer",
      "stopPalm",
      "point",
      "palmsUp",
      "beckon",
      "clap",
      "rubHands",
      "touchFace",
      "palmsTogether",
      "pushGlasses",
      "scratchHead",
      "shrug",
      "nod",
      "shakeHead",
      "bow",
      "chinLift",
      "squareShoulders",
      "slump",
      "thumbsDown",
    ],
    region: [
      "forehead",
      "noseBridge",
      "mouth",
      "chin",
      "templeLeft",
      "templeRight",
      "earLeft",
      "earRight",
      "nape",
    ],
    hand: ["left", "right"],
  },
  rest: {
    place: [
      "side",
      "pocket",
      "hip",
      "crossed",
      "claspedFront",
      "claspedBehind",
      "behindHead",
      "chinRest",
      "elbowSupport",
    ],
  },
  punch: {
    technique: ["straight", "hook", "uppercut"],
    hand: ["lead", "rear"],
    accuracy: ["hit", "graze", "miss", "vector"],
    feint: ["true", "false"],
  },
  kick: {
    technique: ["round", "push"],
    leg: ["lead", "rear"],
    accuracy: ["hit", "graze", "miss", "vector"],
    feint: ["true", "false"],
  },
  closeStrike: {
    technique: [
      "horizontalElbow",
      "risingElbow",
      "descendingElbow",
      "spinningElbow",
      "spinningBackfist",
      "headbutt",
    ],
    arm: ["lead", "rear"],
  },
  footStrike: {
    technique: ["side", "back", "hook", "crescent", "axe", "stomp", "sweep"],
    leg: ["lead", "rear"],
    spin: ["true", "false"],
    jump: ["true", "false"],
  },
  guard: { stance: ["orthodox", "southpaw"] },
  step: { direction: ["forward", "back", "left", "right"] },
  defend: {
    kind: [
      "cover",
      "parry",
      "elbowBlock",
      "highBlock",
      "slip",
      "roll",
      "sway",
      "check",
    ],
    outcome: ["inTime", "late", "fail"],
  },
  flinch: {},
  stagger: {},
  knockdown: {},
  perturb: {},
  knee: { leg: ["lead", "rear"] },
  sit: { back: ["upright", "lean", "slump"] },
  rise: {},
  shift: {},
  handshake: { hand: ["left", "right"] },
  pickUp: { hand: ["left", "right"] },
  putDown: { hand: ["left", "right"] },
  release: { hand: ["left", "right"] },
  handOver: {
    outcome: ["transfer", "withdraw", "decline"],
    hand: ["left", "right"],
    receiverHand: ["left", "right"],
  },
  receive: {
    outcome: ["transfer", "withdraw", "decline"],
    hand: ["left", "right"],
  },
  give: {},
  bend: {
    strategy: ["stoop", "semiSquat", "squat", "auto"],
    hand: ["left", "right"],
  },
  stepOver: { lead: ["left", "right"] },
  brace: { kind: ["impact", "push", "catchBody"] },
  typeText: {},
  touch: {
    kind: [
      "tap",
      "pat",
      "stroke",
      "rub",
      "press",
      "squeeze",
      "hold",
      "scratch",
    ],
    effector: ["palm", "fingertips", "handBack", "fist"],
    tangent: ["up", "across"],
    hand: ["left", "right"],
  },
  handToFace: {
    kind: [
      "drink",
      "sip",
      "eat",
      "bite",
      "phone",
      "read",
      "brushTeeth",
      "comb",
      "washFace",
      "wipeMouth",
    ],
    hand: ["left", "right"],
  },
  crouch: { depth: ["partial", "full"], heels: ["flat", "up"] },
  kneel: { kind: ["one", "both", "sitBack"], knee: ["left", "right"] },
  climbStairs: {
    direction: ["up", "down"],
    pattern: ["stepOverStep", "stepByStep"],
    lead: ["left", "right"],
  },
  throwObject: {
    style: ["overarm", "underarm", "toss"],
    hand: ["left", "right"],
  },
  catchObject: { hands: ["one", "two"], hand: ["left", "right"] },
  stageCatch: {},
  operate: {
    kind: ["button", "knob", "slider", "hinge"],
    hand: ["left", "right"],
  },
  lieDown: { kind: ["supine", "prone", "lateralLeft", "lateralRight"] },
  support: {},
  getUp: { pattern: ["symmetric", "rotation"] },
  crawl: {},
  climbLadder: {},
  clinch: { grip: ["plum", "collarSleeve"], hand: ["left", "right"] },
  kickBall: { foot: ["left", "right"] },
  useTool: {
    tool: ["hammer", "saw", "stir", "screwdriver"],
    hand: ["left", "right"],
  },
  wipe: { hand: ["left", "right"] },
  dress: { item: ["hat", "glasses"] },
  carry: {
    kind: ["oneHand", "twoHands", "hip", "push"],
    hand: ["left", "right"],
  },
  pushPull: {
    way: ["push", "pull", "drag"],
    load: ["light", "moderate", "heavy"],
  },
  kiss: {
    region: [
      "jawLeft",
      "jawRight",
      "forehead",
      "crown",
      "mouth",
      "handBackLeft",
      "handBackRight",
    ],
    side: ["left", "right"],
  },
  highFive: { kind: ["high", "low", "fist"], hand: ["left", "right"] },
  selfAction: {
    kind: ["stretch", "victory", "fistPump", "neckRoll", "shoulderRoll"],
    hand: ["left", "right"],
  },
  exercise: {
    kind: ["squat", "lunge", "highKnees", "jumpingJack"],
    depth: ["quarter", "half", "parallel"],
    side: ["left", "right"],
  },
  stretch: {
    kind: ["neckSide", "crossBody", "overheadSide", "quadriceps", "tree"],
    side: ["left", "right"],
    depth: ["mild", "moderate"],
  },
  dance: {
    kind: ["bounce", "sway", "stepTouch", "boxStep"],
    side: ["left", "right"],
  },
  athletics: { front: ["left", "right"] },
  gymnastics: {},
  martialArt: { kind: ["horseStance", "chokuZuki", "taiChiPush"] },
  chiSau: {},
  ballSport: {
    kind: ["dribble", "dig", "set", "throwIn"],
    hand: ["left", "right"],
  },
  baseball: { kind: ["catcherCrouch", "groundBall", "battingStance"] },
  racket: {
    kind: ["readyPosition", "splitStep", "golfAddress"],
    hand: ["left", "right"],
  },
  swim: { kind: ["treadWater", "frontCrawl"] },
};

interface IMotionHumanLawParameters {
  readonly [parameter: string]: readonly string[];
}

const LEDGER: motionHumanLedger.ILedger = {
  laws: Object.entries(PARAMETERS).map(
    ([law, parameters]): motionHumanLedger.ILaw => ({
      law,
      rows: [
        { row: "default" },
        ...Object.entries(parameters).flatMap(([parameter, values]) =>
          values.map(
            (value): motionHumanLedger.IRow => ({
              row: `${parameter}=${value}`,
            }),
          ),
        ),
      ],
    }),
  ),
};
