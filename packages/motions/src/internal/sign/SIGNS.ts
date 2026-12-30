import { FACES } from "../expression/FACES";
import { pair } from "../expression/pair";
import { shoulders } from "../expression/shoulders";
import { AHEAD } from "../statement/AHEAD";
import { UP } from "../statement/UP";
import { bounded } from "../statement/bounded";
import { FINGERS } from "../whole-body/FINGERS";
import type { IFingers } from "../whole-body/IFingers";
import { tilted } from "../whole-body/tilted";
import type { ISign } from "./ISign";

const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

/** The palm at a place that is counted from the chest. */
const PALM = { from: "chest", surface: "Palm" } as const;

/** Palms lie on each other within ten degrees, and in a clap the striking fingers may cross the others by forty. */
const SLANTED = { turnX: bounded(10), turnY: bounded(40), turnZ: bounded(10) };

/** The head and the neck bow by so many degrees and are level between. */
function nodded(
  head: number,
  neck: number,
  chest: number,
  times: ISign.ITimes,
): ISign & Required<Pick<ISign, "far">> {
  const bent = {
    "head.flexion": head,
    "neck.flexion": neck,
    ...(chest === 0 ? {} : { "chest.flexion": chest }),
  };
  return {
    near: { bends: bent },
    far: { bends: Object.fromEntries(Object.keys(bent).map((key) => [key, 0])) },
    times,
  };
}

/** One hand waits, both meet where it is struck, and both open again. */
function clapped(
  waits: ISign.IPlace,
  struck: ISign.IPlace,
  opens: ISign.IPlace,
  times: ISign.ITimes,
  face: ISign["face"] & object,
): ISign & Required<Pick<ISign, "far">> {
  return {
    near: {
      lead: { fingers: FINGERS.flat, at: opens },
      other: { fingers: FINGERS.flat, at: waits },
    },
    far: {
      other: { at: struck },
      meets: [{ end: "leadPalm", on: "otherPalm", hold: SLANTED }],
    },
    times,
    face,
  };
}

type SinglePose = Omit<ISign, "times" | "far"> & {
  readonly times: Pick<ISign.ITimes, "arrives" | "lasts" | "back">;
};

/** One hand shows a shape at a place. */
function shown(
  fingers: keyof typeof FINGERS,
  at: ISign.IPlace,
  more: Partial<Omit<SinglePose, "near">> & Pick<ISign.IPose, "bends"> = {},
): SinglePose {
  const { bends, ...others } = more;
  return {
    near: {
      lead: { fingers: FINGERS[fingers], at },
      ...(bends === undefined ? {} : { bends }),
    },
    times: { arrives: 0.4, lasts: 0.8 },
    ...others,
  };
}

/** The hand goes from one place to another and back. */
function swayed(
  fingers: keyof typeof FINGERS,
  near: ISign.IPlace,
  far: ISign.IPlace,
  times: ISign.ITimes,
  more: Partial<Omit<ISign, "near" | "far" | "times">> & Pick<ISign.IPose, "bends"> = {},
): ISign & Required<Pick<ISign, "far">> {
  return { ...shown(fingers, near, more), far: { lead: { at: far } }, times };
}

/** The fingers curl to call somebody, and open again. */
function called(
  open: ISign.IHand & { readonly at: ISign.IPlace },
  curled: ISign.IHand["fingers"] & object,
  pointing: ISign.IDirection,
  passes: number,
  cycle: number,
): ISign & Required<Pick<ISign, "far">> {
  return {
    near: { lead: open },
    far: { lead: { fingers: curled, at: { ...open.at, fingers: pointing } } },
    times: { arrives: 0.4, passes, cycle, lasts: 0 },
  };
}

/** One hand is at a place and the other one lies flat on it, finger along finger. */
function joined(
  fingers: IFingers,
  at: ISign.IPlace,
  bends: ISign.IPose["bends"] & object,
): ISign.IPose {
  return {
    lead: { fingers },
    other: { fingers, at },
    meets: palmed(),
    bends,
  };
}

/** The leading palm lies flat on the other one, or slides along it by lengths of the arm. */
function palmed(up?: number): ISign.IPose["meets"] & object {
  return [{ end: "leadPalm", on: "otherPalm", ...(up === undefined ? {} : { up }), hold: FLAT }];
}

/** A site of the hand rests at a place of the body, or goes to another one and back. */
function rubbed(
  end: string,
  fingers: IFingers,
  near: Omit<ISign.IMeet, "end" | "hold">,
  far: Omit<ISign.IMeet, "end" | "hold">,
  times: ISign.ITimes,
  more: Partial<Omit<ISign, "near" | "far" | "times">> & Pick<ISign.IPose, "bends"> = {},
): ISign & Required<Pick<ISign, "far">> {
  const { bends, ...others } = more;
  const on = (
    meet: Omit<ISign.IMeet, "end" | "hold">,
  ): readonly ISign.IMeet[] => [{ end, hold: tilted(50), ...meet }];
  return {
    near: {
      lead: { fingers },
      meets: on(near),
      ...(bends === undefined ? {} : { bends }),
    },
    far: { meets: on(far) },
    times,
    ...others,
  };
}

/** Both hands on the own body, each at the site of its side. */
function laid(
  on: string,
  tilt: number,
  times: ISign.ITimes,
  more: Partial<Omit<ISign, "near" | "far" | "times">> & Pick<ISign.IPose, "bends"> = {},
): ISign {
  const { bends, ...others } = more;
  const hold = tilted(tilt);
  return {
    near: {
      lead: { fingers: FINGERS.eased },
      meets: [
        { end: "leadPalm", on: `lead${on}`, hold },
        { end: "otherPalm", on: `other${on}`, hold },
      ],
      ...(bends === undefined ? {} : { bends }),
    },
    both: true,
    times,
    ...others,
  };
}

/** A back that rounds and a head that hangs. */
function slumped(
  chest: number,
  head: number,
  sunk: Parameters<typeof shoulders>[0],
  times: ISign.ITimes,
): ISign {
  return {
    near: {
      bends: {
        "chest.flexion": chest,
        "head.flexion": head,
        ...shoulders(sunk),
      },
    },
    times,
    face: FACES.defeated,
  };
}

/** The tip of the index at the temple, or beside it. */
function saluted(
  fingers: ISign.IDirection,
  palm: ISign.IDirection,
  { up = 0, ahead = 0 }: Partial<Pick<ISign.IPlace, "up" | "ahead">> = {},
): ISign {
  return {
    near: {
      lead: {
        fingers: { ...FINGERS.flat, Thumb: FINGERS.one.Thumb },
        at: {
          from: "leadTemple",
          surface: "IndexTip",
          out: 0,
          up,
          ahead,
          fingers,
          palm,
        },
      },
    },
    times: { arrives: 0.32, lasts: 1.2, back: 0.25 },
  };
}

/** The palms are on each other within ten degrees. */
const FLAT = { turnX: bounded(10), turnY: bounded(10), turnZ: bounded(10) };

/** To the other hand. */
const INWARD = { x: -1, y: 0, z: 0 } as const;
const UPRIGHT = { ...PALM, fingers: { x: 0, y: 1, z: 0.25 }, palm: INWARD } as const;

/** A beat: raised, struck, raised and struck. */
const BEATEN: ISign.ITimes = {
  arrives: 0.4,
  passes: 1,
  ends: "far",
  cycle: 0.45,
  lasts: 0.2,
};
const RINGED = [{ end: "leadIndexTip", on: "leadThumbTip" }] as const;

/** Laced fingers with the palms to the body. */
const LACED: ISign.IHand = {
  fingers: FINGERS.clasped,
  at: {
    ...PALM,
    out: 0.07,
    up: 0,
    ahead: 0.4,
    fingers: { x: -1, y: 0.2, z: 0 },
    palm: BACK,
  },
};

/** The tips of the index, the middle finger and the thumb of both hands meet, and the palms stay apart. */
const HEART = {
  meets: ["ThumbTip", "IndexTip", "MiddleTip"].map((tip) => ({
    end: `lead${tip}`,
    on: `other${tip}`,
  })),
};
const ARCHED: IFingers = { Ring: [40, 42, 20], Little: [40, 42, 20] };
const ARCHES: IFingers = {
  ...ARCHED,
  Thumb: [10, 0, 0],
  Index: [35, 40, 20],
  Middle: [38, 42, 20],
};

/** The thumb runs over the index and the middle finger. */
const PAID: ISign.IHand & { readonly at: ISign.IPlace } = {
  fingers: {
    Index: [45, 50, 30],
    Middle: [47, 52, 30],
    Ring: [70, 80, 50],
    Little: [70, 80, 50],
  },
  at: {
    ...PALM,
    out: 0.28,
    up: -0.02,
    ahead: 0.43,
    fingers: { x: -0.2, y: 0.6, z: 1 },
    palm: { x: -0.3, y: 1, z: 0 },
  },
};

/** The middle finger pressed on the thumb, and struck into the palm. */
const PRESSED: IFingers = {
  Thumb: [25, 25, 15],
  Index: [20, 30, 15],
  Ring: [80, 90, 60],
  Little: [80, 90, 60],
};
const SNAPPED = {
  ...PALM,
  out: 0.33,
  up: 0.16,
  ahead: 0.4,
  palm: { x: -1, y: 0.1, z: 0.2 },
} as const;

const THUMB: ISign.IPlace = {
  ...PALM,
  out: 0.24,
  up: 0.02,
  ahead: 0.47,
  fingers: { x: -0.5, y: 0, z: 1 },
  palm: { x: -1, y: 0, z: -0.5 },
};
const COUNTED: ISign.IPlace = {
  ...PALM,
  out: 0.26,
  up: 0.17,
  ahead: 0.41,
  fingers: UP,
  palm: AHEAD,
};
const UPWARD = { x: -0.2, y: 1, z: 0 } as const;
const HORNS: readonly [ISign.IPlace, ISign.IPlace] = [
  {
    ...PALM,
    out: 0.38,
    up: 0.43,
    ahead: 0.31,
    fingers: { x: 0, y: 1, z: -0.1 },
    palm: AHEAD,
  },
  {
    ...PALM,
    out: 0.38,
    up: 0.31,
    ahead: 0.4,
    fingers: { x: 0, y: 1, z: 0.5 },
    palm: { x: 0, y: -0.4, z: 1 },
  },
];
const ROCKED = {
  ...PALM,
  out: 0.38,
  up: 0.22,
  ahead: 0.36,
  fingers: { x: 0, y: 1, z: 0.2 },
} as const;
const CLAWED = {
  fingers: { x: 0, y: 1, z: 0.2 },
  palm: { x: -0.1, y: 0, z: 1 },
} as const;
const CLAWING = {
  fingers: { x: 0, y: 1, z: 0.7 },
  palm: { x: -0.1, y: -0.6, z: 1 },
} as const;
const PULLED: ISign.IPlace = {
  ...PALM,
  out: 0.36,
  up: 0,
  ahead: 0.31,
  fingers: { x: 0, y: 1, z: 0.35 },
  palm: { x: -0.3, y: 0, z: -1 },
};
const RAISED: ISign.IPlace = {
  ...PALM,
  out: 0.33,
  up: 0.29,
  ahead: 0.34,
  fingers: { x: 0, y: 1, z: 0.15 },
  palm: { x: -0.3, y: 0, z: -1 },
};
const OPEN = {
  fingers: { x: 0.2, y: 0.15, z: 1 },
  palm: { x: -0.1, y: 1, z: 0 },
} as const;
const CLAP: Readonly<Record<"waits" | "struck" | "opens", ISign.IPlace>> = {
  waits: {
    ...PALM,
    out: 0.14,
    up: -0.05,
    ahead: 0.43,
    fingers: { x: -0.3, y: 0.7, z: 1 },
    palm: { x: -1, y: 0.4, z: 0 },
  },
  struck: {
    ...PALM,
    out: 0.02,
    up: -0.02,
    ahead: 0.43,
    fingers: { x: -0.3, y: 0.7, z: 1 },
    palm: { x: -1, y: 0.4, z: 0 },
  },
  opens: {
    ...PALM,
    out: 0.14,
    up: 0.05,
    ahead: 0.43,
    fingers: { x: -0.4, y: 1, z: 0.7 },
    palm: { x: -1, y: -0.3, z: 0 },
  },
};
const HIGH = { fingers: { x: -0.3, y: 1, z: 0.7 } } as const;
const WEIGHED: readonly [ISign.IPlace, ISign.IPlace] = [
  {
    ...PALM,
    out: 0.38,
    up: -0.21,
    ahead: 0.45,
    fingers: { x: 0.2, y: 0.1, z: 1 },
    palm: UP,
  },
  {
    ...PALM,
    out: 0.38,
    up: 0.05,
    ahead: 0.45,
    fingers: { x: 0.2, y: 0.1, z: 1 },
    palm: UP,
  },
];
const QUOTED: ISign.IPlace = {
  ...PALM,
  out: 0.34,
  up: 0.34,
  ahead: 0.31,
  fingers: UP,
  palm: AHEAD,
};
const HEARTED: Readonly<Record<"near" | "high", ISign.IPlace>> = {
  near: {
    ...PALM,
    out: 0.1,
    up: 0.05,
    ahead: 0.47,
    fingers: { x: -0.75, y: 1, z: 0 },
    palm: { x: -1, y: -0.75, z: 0 },
  },
  high: {
    from: "head",
    surface: "Palm",
    out: 0.12,
    up: 0.59,
    ahead: 0,
    fingers: { x: -1, y: -0.6, z: 0 },
    palm: { x: 0.6, y: -1, z: 0 },
  },
};
const CUT = {
  from: "neck",
  rolls: true,
  up: 0.07,
  ahead: 0.19,
  fingers: { x: -1, y: 0, z: -0.15 },
  palm: DOWN,
} as const;
const PLEADING = {
  "spine.flexion": 6,
  "head.flexion": -6,
  ...shoulders({ up: 6, ahead: 5 }),
};
const WATCHED: ISign.IPlace = {
  ...PALM,
  out: -0.09,
  up: 0.24,
  ahead: 0.47,
  fingers: { x: -1, y: 0.1, z: 0.1 },
  palm: { x: 0, y: -1, z: 0.25 },
};

/** The palm on which the other one is rubbed. */
const RUBBED: ISign.IPlace = {
  ...PALM,
  out: 0.01,
  up: 0,
  ahead: 0.38,
  fingers: { x: -0.25, y: 0.5, z: 1 },
  palm: INWARD,
};
const LEANS = { bends: { "head.abduction": -6 } } as const;
const NODS = { bends: { "head.flexion": 6 }, face: FACES.smile } as const;

/**
 * The usual signs by their names. All places, degrees and seconds are chosen.
 *
 * A sign that touches a thing or somebody else is an act of that thing.
 */
export const SIGNS = {
  // The head.
  nod: nodded(9, 5, 0, { arrives: 0.2, passes: 1, cycle: 0.4, keep: 0.7, lasts: 0, back: 0.2 }),
  nodThoughtful: nodded(11.5, 6.5, 0, { arrives: 0.225, passes: 1, cycle: 0.45, keep: 0.8, lasts: 0, back: 0.225 }),
  nodEmphatic: nodded(11, 6, 3, { arrives: 0.14, passes: 2, cycle: 0.28, keep: 0.8, lasts: 0, back: 0.14 }),
  shake: {
    near: { bends: { "head.twist": 10, "neck.twist": 6 } }, far: { bends: { "head.twist": -10, "neck.twist": -6 } }, times: { arrives: 0.125, passes: 2, cycle: 0.5, keep: 0.8, lasts: 0, back: 0.125 },
  },
  tilt: { near: { bends: { "head.abduction": -10, "neck.abduction": -4 } }, times: { arrives: 0.35, lasts: 0.8 } },
  liftChin: { near: { bends: { "head.flexion": -10, "neck.flexion": -5 } }, times: { arrives: 0.25, lasts: 0.2, back: 0.2 }, face: { browInnerUp: 0.4, ...pair({ browOuterUp: 0.5 }) } },
  callWithHead: { near: { bends: { "head.flexion": -10, "head.abduction": -10, "head.twist": 10 } }, times: { arrives: 0.25, lasts: 0, back: 0.25 } },

  // A hand that greets, from the forearm beside the shoulder, wide and high, at the ribs, and turned on the spot.
  wave: swayed("eased", { ...PALM, out: 0.4, up: 0.28, ahead: 0.34, fingers: { x: -0.35, y: 1, z: 0.1 }, palm: AHEAD }, { ...PALM, out: 0.55, up: 0.24, ahead: 0.34, fingers: { x: 0.45, y: 1, z: 0.1 }, palm: AHEAD },
    { arrives: 0.5, passes: 3, cycle: 0.38, lasts: 0.15 }, { face: FACES.smile }),
  waveWide: swayed("five", { ...PALM, out: 0.28, up: 0.79, ahead: 0.21, fingers: { x: -0.4, y: 1, z: 0.1 }, palm: AHEAD }, { ...PALM, out: 0.66, up: 0.67, ahead: 0.21, fingers: { x: 0.6, y: 1, z: 0.1 }, palm: AHEAD },
    { arrives: 0.5, passes: 4, cycle: 0.32, lasts: 0.1 }, { face: FACES.grin }),
  waveSmall: swayed("eased", { ...PALM, out: 0.34, up: 0.02, ahead: 0.36, fingers: { x: -0.2, y: 1, z: 0.4 }, palm: AHEAD }, { ...PALM, out: 0.4, up: 0.02, ahead: 0.36, fingers: { x: 0.3, y: 1, z: 0.4 }, palm: AHEAD },
    { arrives: 0.5, passes: 2, cycle: 0.34, lasts: 0.1 }, { face: FACES.smile }),
  waveRoyal: swayed("flat", { ...PALM, out: 0.43, up: 0.28, ahead: 0.31, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.7, y: 0, z: 1 } }, { ...PALM, out: 0.43, up: 0.28, ahead: 0.31, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: 0.7, y: 0, z: 1 } },
    { arrives: 0.5, passes: 4, cycle: 0.9, lasts: 0.2 }, { face: FACES.smile }),

  // A hand that is up: stretched, half stretched, by the ear, for a taxi and against somebody.
  raiseHand: shown("flat", { ...PALM, out: 0.33, up: 1.24, ahead: 0.09, fingers: UP, palm: AHEAD }, { times: { arrives: 0.5, lasts: 0.8 } }),
  raiseTired: shown("flat", { ...PALM, out: 0.28, up: 0.93, ahead: 0.19, fingers: UP, palm: AHEAD }, { times: { arrives: 0.5, lasts: 0.8 } }),
  raiseTimid: shown("eased", { from: "head", surface: "Palm", out: 0.33, up: 0.09, ahead: 0.14, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -0.2, y: 0, z: 1 } }, { times: { arrives: 0.5, lasts: 0.8 } }),
  hail: shown("eased", { ...PALM, out: 0.48, up: 0.95, ahead: 0.66, fingers: { x: 0.3, y: 1, z: 0.8 }, palm: { x: 0, y: -0.6, z: 1 } }, { times: { arrives: 0.5, lasts: 0.8 } }),
  stop: shown("five", { ...PALM, out: 0.31, up: 0.38, ahead: 0.86, fingers: UP, palm: AHEAD }, { times: { arrives: 0.3, lasts: 0.9, back: 0.45 }, face: FACES.stern }),

  // Calls with the palm up, with one finger and with the palm down.
  beckon: called({ fingers: FINGERS.eased, at: { ...PALM, out: 0.24, up: -0.02, ahead: 0.47, fingers: { x: -0.1, y: 0.4, z: 1 }, palm: UPWARD } },
    { ...FINGERS.eased, Index: [60, 70, 35, 4], Middle: [65, 72, 35], Ring: [67, 75, 38], Little: [70, 78, 38, 6] }, { x: -0.1, y: 0.75, z: 1 }, 2, 0.55),
  beckonFinger: called({ fingers: FINGERS.one, at: { ...PALM, out: 0.22, up: 0, ahead: 0.45, fingers: { x: -0.1, y: 0.4, z: 1 }, palm: UPWARD } }, { ...FINGERS.one, Index: [45, 75, 40] }, { x: -0.1, y: 0.58, z: 1 }, 2, 0.5),
  beckonDown: called({ fingers: FINGERS.eased, at: { ...PALM, out: 0.31, up: 0.12, ahead: 0.6, fingers: { x: 0, y: 0.1, z: 1 }, palm: DOWN } },
    { ...FINGERS.eased, Index: [65, 65, 35, 4], Middle: [70, 67, 35], Ring: [72, 70, 38], Little: [75, 73, 38, 6] }, { x: 0, y: -0.35, z: 1 }, 3, 0.45),

  // Signs that stand for a word.
  thumbUp: shown("thumbUp", THUMB, NODS),
  thumbUpHigh: shown("thumbUp", { ...THUMB, from: "head", out: 0, up: 0.57, ahead: 0.09 }, NODS),
  thumbDown: shown("thumbUp", { ...THUMB, out: 0.26, palm: { x: 1, y: 0, z: 0.5 } }, { bends: { "head.flexion": 3 }, face: { ...pair({ browDown: 0.5, mouthFrown: 0.5 }), mouthShrugLower: 0.25 } }),
  ok: {
    near: { lead: { fingers: FINGERS.ring, at: { ...PALM, out: 0.29, up: 0.17, ahead: 0.43, fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.15, y: 0, z: 1 } } }, meets: [{ end: "leadIndexTip", on: "leadThumbTip" }], bends: NODS.bends },
    times: { arrives: 0.4, lasts: 0.8 }, face: FACES.smile,
  },
  victory: shown("victory", { ...PALM, out: 0.29, up: 0.21, ahead: 0.43, fingers: { x: 0, y: 1, z: 0.15 }, palm: AHEAD }, { ...LEANS, face: FACES.grin }),
  victoryAtCheek: shown("victory", { from: "head", surface: "Palm", out: 0.21, up: 0.07, ahead: 0.22, fingers: { x: -0.25, y: 1, z: 0 }, palm: BACK }, { ...LEANS, face: FACES.grin }),
  horns: swayed("horns", HORNS[0], HORNS[1], { arrives: 0.4, passes: 3, cycle: 0.4, lasts: 0.3 }, { face: FACES.grin }),
  hornsHigh: swayed("horns", { ...HORNS[0], from: "head", out: 0.12, up: 0.74, ahead: 0 }, { ...HORNS[1], from: "head", out: 0.12, up: 0.62, ahead: 0.09 }, { arrives: 0.4, passes: 3, cycle: 0.4, lasts: 0.3 }, { face: FACES.grin }),
  // The hand rocks about its own length.
  shaka: swayed("shaka", { ...ROCKED, palm: { x: -0.5, y: 0, z: -1 } }, { ...ROCKED, palm: { x: -1, y: 0, z: 0.3 } }, { arrives: 0.4, passes: 3, cycle: 0.45, lasts: 0.2 }, { face: FACES.smile }),
  claws: swayed("claw", { ...PALM, out: 0.29, up: 0.14, ahead: 0.38, ...CLAWED }, { ...PALM, out: 0.29, up: 0.05, ahead: 0.47, ...CLAWING }, { arrives: 0.4, passes: 1, cycle: 0.5, lasts: 0.6 }, { both: true, bends: { "chest.flexion": 6 }, face: FACES.grin }),
  clawsAtCheeks: swayed("claw", { from: "head", surface: "Palm", out: 0.29, up: 0.09, ahead: 0.34, ...CLAWED }, { from: "head", surface: "Palm", out: 0.29, up: 0.02, ahead: 0.41, ...CLAWING }, { arrives: 0.4, passes: 1, cycle: 0.5, lasts: 0.6 },
    { both: true, bends: { "chest.flexion": 6 }, face: FACES.grin }),

  // Numbers on the fingers of one hand.
  one: shown("one", COUNTED), two: shown("two", COUNTED), three: shown("three", COUNTED), four: shown("four", COUNTED), five: shown("five", COUNTED),

  // What one does not know, and what one offers.
  shrug: {
    near: { lead: { fingers: FINGERS.eased, at: { ...PALM, out: 0.45, up: -0.05, ahead: 0.42, fingers: { x: 0.6, y: 0.15, z: 1 }, palm: { x: -0.1, y: 1, z: 0 } } }, bends: { "leadShoulder.abduction": 25, "otherShoulder.abduction": 25, "head.abduction": -6 } },
    both: true, times: { arrives: 0.35, lasts: 0.4 }, face: { ...pair({ browOuterUp: 0.4, mouthFrown: 0.35 }), browInnerUp: 0.4, mouthShrugLower: 0.45 },
  },
  openPalms: shown("eased", { ...PALM, out: 0.31, up: -0.02, ahead: 0.52, ...OPEN }, { both: true, times: { arrives: 0.4, lasts: 0.6 } }),
  offerPalm: shown("eased", { ...PALM, out: 0.5, up: -0.45, ahead: 0.52, ...OPEN }, { times: { arrives: 0.4, lasts: 0.6 } }),

  // Applause: polite, warm, once for attention, over the head, and slow from wide arms with nothing kind in it.
  clap: clapped(CLAP.waits, CLAP.struck, CLAP.opens, { arrives: 0.4, passes: 5, cycle: 0.45, lasts: 0 }, FACES.smile),
  clapWarmly: clapped({ ...CLAP.waits, ...HIGH, out: 0.17, up: 0.16 }, { ...CLAP.struck, ...HIGH, up: 0.17 }, { ...CLAP.opens, out: 0.17, up: 0.24, fingers: { x: -0.4, y: 1, z: 0.5 } }, { arrives: 0.4, passes: 8, cycle: 0.31, lasts: 0 }, FACES.grin),
  clapOnce: clapped({ ...CLAP.waits, ...HIGH, out: 0.17, up: 0.16 }, { ...CLAP.struck, ...HIGH, up: 0.17 }, { ...CLAP.opens, out: 0.17, up: 0.24, fingers: { x: -0.4, y: 1, z: 0.5 } }, { arrives: 0.4, passes: 1, cycle: 0.35, lasts: 0 }, FACES.stern),
  clapOverhead: clapped({ ...CLAP.waits, from: "head", out: 0.16, up: 0.52, ahead: 0.09 }, { ...CLAP.struck, from: "head", up: 0.55, ahead: 0.09 }, { ...CLAP.opens, from: "head", out: 0.16, up: 0.57, ahead: 0.09 },
    { arrives: 0.6, passes: 5, cycle: 0.45, lasts: 0 }, FACES.smile),
  clapSlowly: clapped({ ...CLAP.waits, out: 0.34, up: 0.02, ahead: 0.45, fingers: { x: -0.1, y: 0.7, z: 1 } }, { ...CLAP.struck, up: 0.05, ahead: 0.45 }, { ...CLAP.opens, out: 0.34, up: 0.14, ahead: 0.45, fingers: { x: -0.1, y: 1, z: 0.7 } },
    { arrives: 0.6, passes: 3, cycle: 1.2, lasts: 0 }, FACES.sly),

  // Triumph: a raised fist that is pulled down and driven up again, and both fists over the head.
  pumpFist: swayed("fist", RAISED, PULLED, { arrives: 0.4, passes: 1, cycle: 0.45, lasts: 0.3 }, { bends: { "spine.flexion": 4 }, face: FACES.grin }),
  pumpFistHigh: swayed("fist", { ...RAISED, from: "head", out: 0.28, up: 0.74, ahead: 0.09 }, { ...PULLED, out: 0.47, up: 0.4 }, { arrives: 0.4, passes: 1, cycle: 0.45, lasts: 0.3 }, { bends: { "spine.flexion": 4 }, face: FACES.grin }),
  cheer: swayed("fist", { ...PALM, out: 0.41, up: 0.88, ahead: 0.12, fingers: UP, palm: { x: -0.5, y: 0, z: 1 } }, { ...PALM, out: 0.47, up: 0.52, ahead: 0.21, fingers: UP, palm: { x: -0.5, y: 0, z: 1 } },
    { arrives: 0.4, passes: 2, cycle: 0.38, lasts: 0.5 }, { both: true, bends: { "chest.flexion": -6, "head.flexion": -8 }, face: FACES.grin }),

  // A hand on the own body.
  handOnHeart: { near: { lead: { fingers: FINGERS.eased }, meets: [{ end: "leadPalm", on: "leftChest", hold: tilted(45) }] }, times: { arrives: 0.45, lasts: 0.4, back: 0.45 } },
  handOverMouth: {
    near: { lead: { fingers: FINGERS.eased }, meets: [{ end: "leadPalm", on: "mouth", hold: tilted(45) }], bends: { "head.flexion": 4 } }, times: { arrives: 0.35, lasts: 1, back: 0.5 },
    face: { ...pair({ eyeWide: 0.6, browOuterUp: 0.5 }), browInnerUp: 0.6 },
  },
  handOverFace: {
    near: { lead: { fingers: FINGERS.eased }, meets: [{ end: "leadPalm", on: "forehead", hold: tilted(45) }], bends: { "head.flexion": 14, "neck.flexion": 6 } }, times: { arrives: 0.45, lasts: 1.2, back: 0.6 }, face: FACES.exasperated,
  },
  handsOnThighs: { near: { lead: { fingers: FINGERS.eased }, meets: [{ end: "leadPalm", on: "leadThighFront", hold: tilted(50) }, { end: "otherPalm", on: "otherThighFront", hold: tilted(50) }] }, both: true, times: { arrives: 0.4, lasts: 1 } },

  // Against what comes: both palms before the chest, both fists before the cheeks, and a head that goes aside with a slap.
  wardOff: shown("five", { ...PALM, out: 0.3, up: 0.2, ahead: 0.7, fingers: UP, palm: AHEAD }, { both: true, times: { arrives: 0.35, lasts: 0.7, back: 0.7 }, face: FACES.startled }),
  guardFace: {
    near: { lead: { fingers: FINGERS.fist }, meets: [{ end: "leadPalm", on: "leadCheek", clear: 0.08, hold: tilted(60) }, { end: "otherPalm", on: "otherCheek", clear: 0.08, hold: tilted(60) }] },
    both: true, times: { arrives: 0.2, lasts: 0.3, back: 0.4 }, face: FACES.startled,
  },
  struckAside: { near: { bends: { "neck.twist": 10, "head.twist": 14, "head.abduction": -10 } }, times: { arrives: 0.12, lasts: 0.2, back: 0.5 } },
  // The back of the wrist comes up before the chest, and the eyes and the head go to it.
  readWatch: {
    near: { lead: { fingers: FINGERS.eased, at: { ...PALM, out: 0.07, up: 0.02, ahead: 0.47, fingers: { x: -0.9, y: 0.1, z: 0.35 }, palm: { x: 0, y: -0.8, z: 0.6 } } }, bends: { "head.flexion": 18 } },
    times: { arrives: 0.5, lasts: 0.8 }, looks: "leadWrist",
  },

  // Beside speech: beats on a stress by a flick, a tap, a hand that opens and a ring of thumb and index, and the edge of a hand.
  beat: swayed("eased", { ...PALM, out: 0.22, up: -0.14, ahead: 0.47, fingers: { x: -0.3, y: 0.5, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } }, { ...PALM, out: 0.24, up: -0.21, ahead: 0.5, fingers: { x: -0.2, y: -0.3, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } }, BEATEN),
  beatDown: swayed("eased", { ...PALM, out: 0.22, up: -0.1, ahead: 0.47, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.6, z: 0 } }, { ...PALM, out: 0.22, up: -0.24, ahead: 0.47, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.6, z: 0 } }, BEATEN),
  beatOpen: {
    near: { lead: { fingers: FINGERS.rounded, at: { ...PALM, out: 0.22, up: -0.14, ahead: 0.45, fingers: { x: -0.4, y: 0.2, z: 1 }, palm: { x: -0.5, y: 1, z: 0 } } } },
    far: { lead: { fingers: FINGERS.five, at: { ...PALM, out: 0.28, up: -0.21, ahead: 0.5, fingers: { x: 0, y: 0.1, z: 1 }, palm: UPWARD } } }, times: BEATEN,
  },
  beatPinched: {
    near: { lead: { fingers: FINGERS.ring, at: { ...PALM, out: 0.19, up: -0.07, ahead: 0.47, fingers: { x: -0.3, y: 0.6, z: 1 }, palm: { x: -0.4, y: -0.3, z: 1 } } }, meets: RINGED },
    far: { lead: { at: { ...PALM, out: 0.19, up: -0.17, ahead: 0.52, fingers: { x: -0.3, y: 0.2, z: 1 }, palm: { x: -0.4, y: -0.8, z: 1 } } }, meets: RINGED }, times: BEATEN,
  },
  chop: swayed("flat", { ...PALM, out: 0.16, up: 0.07, ahead: 0.43, fingers: { x: 0, y: 0.7, z: 1 }, palm: INWARD }, { ...PALM, out: 0.16, up: -0.21, ahead: 0.5, fingers: AHEAD, palm: INWARD }, BEATEN, { bends: { "head.flexion": 5 } }),
  chopPinched: {
    near: { lead: { fingers: FINGERS.ring, at: { ...PALM, out: 0.16, up: 0.12, ahead: 0.43, fingers: { x: -0.2, y: 0.8, z: 1 }, palm: { x: -0.6, y: 0, z: 1 } } }, meets: RINGED, bends: { "head.flexion": 5 } },
    far: { lead: { at: { ...PALM, out: 0.16, up: -0.12, ahead: 0.52, fingers: { x: -0.2, y: 0.2, z: 1 }, palm: { x: -0.6, y: -1, z: 0.6 } } }, meets: RINGED }, times: BEATEN,
  },

  // Oneself, somebody behind, a thing that is offered or that is tiny.
  pointAtSelf: { near: { lead: { fingers: FINGERS.eased }, meets: [{ end: "leadPalm", on: "sternum", hold: tilted(35) }] }, times: { arrives: 0.5, lasts: 0.5 } },
  pointBehind: shown("thumbUp", { ...PALM, out: 0.41, up: 0.34, ahead: 0.26, fingers: UP, palm: INWARD }, { times: { arrives: 0.5, lasts: 0.5 } }),
  present: shown("five", { ...PALM, out: 0.28, up: -0.16, ahead: 0.52, fingers: { x: 0.1, y: 0.1, z: 1 }, palm: UPWARD }, { times: { arrives: 0.5, lasts: 0.5 } }),
  tiny: shown("pinched", { ...PALM, out: 0.19, up: 0.16, ahead: 0.5, fingers: { x: -0.3, y: 1, z: 0.4 }, palm: { x: -1, y: 0, z: 0.4 } }, { times: { arrives: 0.5, lasts: 0.5 } }),

  // Thoughts that are weighed, swept aside, gathered, laid before somebody and thrown away, marks of quotation, and a moment that is asked for.
  weigh: {
    near: { lead: { fingers: FINGERS.five, at: WEIGHED[0] }, other: { fingers: FINGERS.five, at: WEIGHED[1] }, bends: { "head.abduction": -5 } },
    far: { lead: { at: WEIGHED[1] }, other: { at: WEIGHED[0] }, bends: { "head.abduction": 5 } }, times: { arrives: 0.5, passes: 2, cycle: 0.9, lasts: 0.5 },
  },
  sweepAside: swayed("flat", { ...PALM, out: 0.03, up: -0.09, ahead: 0.45, fingers: { x: -0.5, y: 0.2, z: 1 }, palm: { x: 1, y: 0, z: 0.4 } }, { ...PALM, out: 0.53, up: -0.12, ahead: 0.4, fingers: { x: 0.6, y: 0, z: 1 }, palm: { x: 1, y: -0.3, z: 0 } },
    { arrives: 0.5, ends: "far", cycle: 0.8, lasts: 0.5 }),
  gather: {
    near: { lead: { fingers: FINGERS.five, at: { ...PALM, out: 0.53, up: -0.05, ahead: 0.43, fingers: { x: 0.3, y: 0.2, z: 1 }, palm: { x: -1, y: 0.2, z: 0.2 } } } },
    far: { lead: { fingers: FINGERS.cupped, at: { ...PALM, out: 0.12, up: -0.09, ahead: 0.47, fingers: { x: 0, y: 0.2, z: 1 }, palm: { x: -1, y: 0.2, z: 0 } } } }, both: true, times: { arrives: 0.5, ends: "far", cycle: 1, lasts: 0.5 },
  },
  appeal: shown("five", { ...PALM, out: 0.38, up: -0.16, ahead: 0.52, fingers: { x: 0.15, y: 0.1, z: 1 }, palm: { x: -0.15, y: 1, z: 0 } }, { both: true, times: { arrives: 0.5, lasts: 0.8 }, bends: { "chest.flexion": 8 }, face: { browInnerUp: 0.4 } }),
  dismiss: swayed("eased", { ...PALM, out: 0.24, up: 0.16, ahead: 0.36, fingers: { x: -0.2, y: 0.9, z: 0.6 }, palm: { x: -0.3, y: -0.4, z: -1 } }, { ...PALM, out: 0.4, up: 0, ahead: 0.52, fingers: { x: 0.3, y: -0.7, z: 1 }, palm: { x: 0, y: -1, z: -0.7 } },
    { arrives: 0.35, passes: 1, cycle: 0.45, lasts: 0 }, { bends: { "head.twist": -10 } }),
  quote: { ...shown("two", QUOTED), far: { lead: { fingers: { ...FINGERS.two, Index: [40, 75, 40, 12], Middle: [40, 75, 40, -12] }, at: QUOTED } }, both: true, times: { arrives: 0.4, passes: 2, cycle: 0.36, lasts: 0.15 } },
  askMoment: shown("eased", { ...PALM, out: 0.24, up: 0, ahead: 0.52, fingers: { x: -0.1, y: 1, z: 0.4 }, palm: { x: 0, y: -0.3, z: 1 } }, { times: { arrives: 0.5, lasts: 0.5 } }),
  askMomentFinger: shown("one", { ...PALM, out: 0.28, up: 0.22, ahead: 0.4, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.4, y: 0, z: 1 } }, { times: { arrives: 0.5, lasts: 0.5 } }),

  // Signs that two hands make together, or a digit on another one.
  heart: {
    near: { lead: { fingers: ARCHED, at: HEARTED.near }, other: { fingers: ARCHES, at: HEARTED.near }, ...HEART }, times: { arrives: 0.6, lasts: 1.4 }, face: FACES.smile,
  },
  heartHigh: {
    near: { lead: { fingers: ARCHED, at: HEARTED.high }, other: { fingers: ARCHES, at: HEARTED.high }, ...HEART }, times: { arrives: 0.8, lasts: 1.4 }, face: FACES.grin,
  },
  heartOfFingers: {
    near: {
      lead: { fingers: { Index: [30, 45, 30], Middle: FINGERS.one.Middle, Ring: FINGERS.one.Ring, Little: FINGERS.one.Little }, at: { from: "head", surface: "Palm", out: 0.24, up: 0, ahead: 0.29, fingers: { x: -0.2, y: 1, z: 0.1 }, palm: { x: -0.1, y: 0, z: 1 } } },
      meets: [{ end: "leadThumbPad", on: "leadIndexPad", hold: tilted(60) }], bends: LEANS.bends,
    },
    times: { arrives: 0.4, lasts: 1.4 }, face: FACES.smile,
  },
  timeOut: {
    near: {
      lead: { fingers: FINGERS.flat }, other: { fingers: FINGERS.flat, at: { ...PALM, out: 0.02, up: 0.16, ahead: 0.45, fingers: { x: -1, y: 0, z: 0.2 }, palm: DOWN } },
      meets: [{ end: "leadMiddleTip", on: "otherPalm", hold: { turnX: bounded(20), turnZ: bounded(20) } }],
    },
    times: { arrives: 0.4, lasts: 1, back: 0.4 },
  },
  // The middle finger bends across the index until both skins meet.
  crossFingers: {
    near: {
      lead: { fingers: { Thumb: FINGERS.one.Thumb, Index: [0, 0, 0, -3], Middle: [20, 25, 10, 6.4], Ring: FINGERS.one.Ring, Little: FINGERS.one.Little }, at: { ...PALM, out: 0.34, up: 0.21, ahead: 0.38, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.2, y: 0, z: 1 } } },
      meets: [{ end: "leadMiddlePad", on: "leadIndexPad", hold: tilted(40) }],
    },
    times: { arrives: 0.4, lasts: 1.5 }, face: FACES.hopeful,
  },
  money: {
    near: { lead: PAID, meets: [{ end: "leadThumbPad", on: "leadIndexPad", hold: tilted(60) }] }, far: { lead: { at: PAID.at }, meets: [{ end: "leadThumbPad", on: "leadMiddlePad", hold: tilted(60) }] },
    times: { arrives: 0.4, passes: 3, ends: "far", cycle: 0.28, lasts: 0 }, face: FACES.sly,
  },
  // A tip is drawn past the throat to the own side, once as a threat, and thrice to end a take.
  cutThroat: swayed("one", { ...CUT, surface: "IndexTip", out: -0.1 }, { ...CUT, surface: "IndexTip", out: 0.14 }, { arrives: 0.4, ends: "far", cycle: 0.6, lasts: 0.25 }, { face: pair({ browDown: 0.72, eyeSquint: 0.4, mouthPress: 0.5 }) }),
  cutTake: swayed("flat", { ...CUT, surface: "MiddleTip", out: -0.1 }, { ...CUT, surface: "MiddleTip", out: 0.14 }, { arrives: 0.4, passes: 2, ends: "far", cycle: 0.54, lasts: 0 }, { face: FACES.determined }),

  // A tip at the temple or the brim: with the palm down, with the palm ahead, and two fingers that flick off.
  salute: saluted({ x: -0.75, y: 0.65, z: 0.15 }, { x: -0.2, y: -0.7, z: 0.6 }),
  salutePalmOut: saluted({ x: -0.75, y: 0.65, z: 0 }, AHEAD),
  saluteAtBrim: saluted({ x: -0.75, y: 0.65, z: 0.15 }, { x: -0.2, y: -0.7, z: 0.6 }, { up: 0.1, ahead: 0.09 }),
  saluteLightly: {
    near: { lead: { fingers: FINGERS.paired, at: { from: "leadTemple", surface: "IndexTip", out: 0, up: 0, ahead: 0, fingers: { x: -0.6, y: 0.8, z: 0 }, palm: { x: 0, y: -0.2, z: 1 } } }, bends: { "head.abduction": 5 } },
    far: { lead: { at: { from: "leadTemple", surface: "IndexTip", out: 0.17, up: 0.09, ahead: 0.22, fingers: { x: 0.2, y: 0.8, z: 0.6 }, palm: { x: -0.3, y: -0.4, z: 1 } } } }, times: { arrives: 0.3, ends: "far", cycle: 0.4, lasts: 0.15, back: 0.35 }, face: FACES.sly,
  },

  // Palms joined in greeting, the higher and the lower the bow the higher the other one stands, and hands clasped in prayer and in a plea.
  joinPalms: { near: joined(FINGERS.flat, { ...UPRIGHT, out: 0, up: 0.05, ahead: 0.36 }, { "spine.flexion": 8, "head.flexion": 6 }), times: { arrives: 0.6, lasts: 1.4 }, face: FACES.smile },
  joinPalmsAtNose: { near: joined(FINGERS.flat, { ...UPRIGHT, from: "head", out: 0, up: 0, ahead: 0.31 }, { "spine.flexion": 10, "head.flexion": 14 }), times: { arrives: 0.6, lasts: 1.4 } },
  joinPalmsAtBrow: { near: joined(FINGERS.flat, { ...UPRIGHT, from: "head", out: 0, up: 0.09, ahead: 0.29 }, { "spine.flexion": 20, "head.flexion": 20 }), times: { arrives: 0.6, lasts: 1.4 } },
  pray: { near: joined(FINGERS.clasped, { ...UPRIGHT, out: 0, up: 0.09, ahead: 0.43 }, { "head.flexion": 18 }), times: { arrives: 0.6, lasts: 1.4 }, face: FACES.serene },
  plead: {
    near: joined(FINGERS.clasped, { ...UPRIGHT, out: 0, up: 0.26, ahead: 0.57 }, PLEADING), far: { other: { at: { ...UPRIGHT, out: 0, up: 0.16, ahead: 0.59 } }, meets: palmed(), bends: { "chest.flexion": 3 } },
    times: { arrives: 0.4, passes: 3, cycle: 0.45, lasts: 0.4 }, face: FACES.imploring,
  },

  // Attitudes: a back that gives way, one that opens with fists at the sides, a shy one, a face that is hidden and a head that is held.
  slump: slumped(18, 14, { up: -4.5, ahead: 9 }, { arrives: 0.7, lasts: 1.2, back: 0.8 }),
  slumpDeep: slumped(28, 24, { up: -7, ahead: 14 }, { arrives: 1.7, lasts: 2, back: 1 }),
  squareShoulders: {
    near: { lead: { fingers: FINGERS.fist }, bends: { "chest.flexion": -8, "head.flexion": -4, ...shoulders({ up: -3, ahead: -10 }) } }, both: true, times: { arrives: 0.45, lasts: 1.2, back: 0.6 }, face: FACES.determined,
  },
  shy: {
    near: {
      lead: { fingers: FINGERS.clasped }, other: { fingers: FINGERS.clasped, at: { ...PALM, out: 0, up: -0.7, ahead: 0.3, fingers: { x: -0.6, y: -0.8, z: 0.1 }, palm: BACK } }, meets: [{ end: "leadPalm", on: "otherHandBack", hold: tilted(50) }],
      bends: { "head.flexion": 12, "head.twist": 14, "head.abduction": -6, "chest.flexion": 4, "spine.twist": 4, ...shoulders({ up: 12, ahead: 6 }) },
    },
    times: { arrives: 0.6, lasts: 1.6, back: 0.7 }, face: FACES.sheepish,
  },
  hideFace: laid("Cheek", 50, { arrives: 0.7, lasts: 1.6, back: 0.8 }, { face: FACES.aching, bends: { "head.flexion": 20, "neck.flexion": 8, "chest.flexion": 10, ...shoulders({ up: 6, ahead: 12 }) } }),
  headInHands: laid("Temple", 35, { arrives: 0.8, lasts: 1.2 }, { face: FACES.aching, bends: { "spine.flexion": 6, "chest.flexion": 12, "head.flexion": 18 } }),
  coverEars: laid("Ear", 50, { arrives: 0.6, lasts: 1, back: 0.6 }),
  hugSelf: {
    near: { lead: { fingers: FINGERS.eased }, meets: [{ end: "leadPalm", on: "otherUpperArmOuter", hold: tilted(50) }, { end: "otherPalm", on: "leadUpperArmOuter", hold: tilted(50) }] }, both: true, times: { arrives: 0.6, lasts: 1, back: 0.6 },
  },

  // Joy that shakes both fists, arms that open to a guest or for an embrace, and rage.
  triumph: swayed("fist", { ...PALM, out: 0.76, up: 1.21, ahead: 0.12, fingers: { x: 0.35, y: 1, z: 0 }, palm: { x: -0.3, y: 0, z: 1 } }, { ...PALM, out: 0.81, up: 1.05, ahead: 0.19, fingers: { x: 0.25, y: 1, z: 0.2 }, palm: { x: -0.3, y: 0, z: 1 } },
    { arrives: 0.35, passes: 4, cycle: 0.28, lasts: 0.8, back: 0.6 }, { both: true, bends: { "chest.flexion": -8, "head.flexion": -12 }, face: FACES.grin }),
  welcome: shown("eased", { ...PALM, out: 0.66, up: -0.05, ahead: 0.4, fingers: { x: 0.4, y: 0.1, z: 1 }, palm: { x: -0.3, y: 1, z: 0.4 } }, { both: true, times: { arrives: 0.6, lasts: 1.2, back: 0.7 }, bends: { "spine.flexion": 4, "head.flexion": -3 }, face: FACES.smile }),
  openArms: shown("eased", { ...PALM, out: 0.93, up: 0.14, ahead: 0.36, fingers: { x: 0.9, y: 0.2, z: 0.6 }, palm: { x: -0.5, y: 0.4, z: 0.9 } }, { both: true, times: { arrives: 0.7, lasts: 1, back: 0.7 }, bends: { "spine.flexion": 6, "chest.flexion": -6, "head.flexion": -4 }, face: FACES.grin }),
  rage: swayed("fist", { ...PALM, out: 0.41, up: 0.16, ahead: 0.34, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.8, y: 0, z: -0.4 } }, { ...PALM, out: 0.41, up: 0.09, ahead: 0.38, fingers: { x: 0, y: 1, z: 0.35 }, palm: { x: -0.8, y: 0, z: -0.4 } },
    { arrives: 0.3, passes: 4, cycle: 0.22, lasts: 0.6, back: 0.7 }, { both: true, bends: { "chest.flexion": 6, "spine.flexion": 10, "head.flexion": -16, ...shoulders({ up: 10 }) }, face: FACES.stern }),

  // Restlessness: laced hands that go over the head or push out until the knuckles crack, and a finger that snaps.
  stretch: {
    near: { lead: LACED }, far: { lead: { at: { from: "head", surface: "Palm", out: 0.07, up: 0.69, ahead: 0, fingers: INWARD, palm: UP } }, bends: { "chest.flexion": -12, "spine.flexion": -6, "head.flexion": -8 } }, both: true,
    times: { arrives: 0.6, ends: "far", cycle: 1.8, lasts: 1.6, back: 0.9 },
  },
  crackKnuckles: { near: { lead: LACED }, far: { lead: { at: { ...PALM, out: 0.07, up: 0.05, ahead: 0.79, fingers: INWARD, palm: AHEAD } } }, both: true, times: { arrives: 0.5, ends: "far", cycle: 0.8, lasts: 0.8, back: 0.6 }, face: FACES.determined },
  snap: {
    near: { lead: { fingers: PRESSED, at: { ...SNAPPED, fingers: { x: -0.4, y: 0.9, z: 0.5 } } }, meets: [{ end: "leadMiddleTip", on: "leadThumbTip" }] },
    far: { lead: { fingers: { ...PRESSED, Thumb: [10, 10, 5], Middle: [85, 85, 50] }, at: { ...SNAPPED, fingers: { x: -0.73, y: 0.76, z: 0.48 } } } }, times: { arrives: 0.5, ends: "far", cycle: 0.1, lasts: 0.4 }, face: FACES.eureka,
  },

  // A hand at the own head, neck, trunk or wrist. A finger on the lips is upright, as the site of the mouth has its `+Z` up.
  hush: {
    near: { lead: { fingers: FINGERS.one }, meets: [{ end: "leadIndexPad", on: "mouth", hold: { turnX: bounded(35), turnY: bounded(25), turnZ: bounded(35) } }], bends: { "spine.flexion": 5 } }, times: { arrives: 0.4, lasts: 1.2 }, face: FACES.hush,
  },
  cupEar: {
    near: { lead: { fingers: FINGERS.earCup, at: { from: "head", surface: "Palm", out: 0.19, up: 0, ahead: -0.05, fingers: { x: 0.1, y: 1, z: 0.1 }, palm: { x: -0.35, y: 0, z: 1 } } }, bends: { "spine.flexion": 8, "head.twist": -28 } }, times: { arrives: 0.5, lasts: 1.5 }, face: FACES.listening,
  },
  tapWatch: {
    near: { lead: { fingers: FINGERS.one }, other: { fingers: FINGERS.eased, at: WATCHED }, meets: [{ end: "leadIndexTip", on: "otherWrist", clear: 0.05, hold: tilted(50) }] },
    far: { other: { at: WATCHED }, meets: [{ end: "leadIndexTip", on: "otherWrist", hold: tilted(50) }] }, times: { arrives: 0.5, passes: 2, cycle: 0.22, lasts: 0.4 }, face: FACES.impatient,
  },
  strokeChin: rubbed("leadIndexPad", FINGERS.cradling, { on: "leadJaw" }, { on: "chin" }, { arrives: 0.5, passes: 3, cycle: 0.9, lasts: 0 }, { bends: { "head.flexion": -3, "head.abduction": 4, "leftEye.flexion": -11, "rightEye.flexion": -11 }, face: FACES.thoughtful }),
  rubTemples: {
    near: { lead: { fingers: FINGERS.twoPads }, meets: ["lead", "other"].map((
      role,
    ) => ({ end: `${role}MiddlePad`, on: `${role}Temple`, up: 0.02, hold: tilted(45) })), bends: { "head.flexion": 8 } },
    far: { lead: {}, meets: ["lead", "other"].map((role) => ({ end: `${role}MiddlePad`, on: `${role}Temple`, up: -0.02, hold: tilted(45) })) }, both: true, times: { arrives: 0.5, passes: 4, cycle: 0.6, lasts: 0 }, face: FACES.aching,
  },
  rubNeck: rubbed("leadPalm", FINGERS.eased, { on: "nape" }, { on: "leadNeck" }, { arrives: 0.6, passes: 2, cycle: 0.7, lasts: 0 }, { bends: { "head.flexion": 8, "head.abduction": -6, ...shoulders({ up: 8 }) }, face: FACES.sheepish }),
  rubHands: {
    near: { lead: { fingers: FINGERS.flat }, other: { fingers: FINGERS.flat, at: RUBBED }, meets: palmed(0.06) }, far: { other: { at: RUBBED }, meets: palmed(-0.06) }, times: { arrives: 0.4, passes: 4, cycle: 0.45, lasts: 0 }, face: FACES.grin,
  },
  scratchHead: rubbed("leadIndexTip", FINGERS.one, { on: "leadTemple" }, { on: "leadTemple", up: -0.05 }, { arrives: 0.35, passes: 2, cycle: 0.45, lasts: 0.35, back: 0.35 }),
  pushGlasses: rubbed("leadIndexTip", FINGERS.one, { on: "noseBridge", up: -0.02 }, { on: "noseBridge" }, { arrives: 0.35, ends: "far", cycle: 0.45, lasts: 0.35, back: 0.35 }),
  patBelly: rubbed("leadPalm", FINGERS.flat, { on: "abdomen" }, { on: "abdomen", clear: 0.1 }, { arrives: 0.5, passes: 2, cycle: 0.45, lasts: 0 }),
} as const satisfies Record<string, ISign>;
