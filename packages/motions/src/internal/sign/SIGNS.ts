import { bounded } from "../statement/bounded";
import { FACES } from "../expression/FACES";
import { pair } from "../expression/pair";
import { FINGERS } from "../whole-body/FINGERS";
import { tilted } from "../whole-body/tilted";
import type { ISign } from "./ISign";

const UP = { x: 0, y: 1, z: 0 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

/** Palms lie on each other within ten degrees, and in a clap the striking fingers may cross the others by forty. */
const SLANTED = { turnX: bounded(10), turnY: bounded(40), turnZ: bounded(10) };

/** The head and the neck bow by so many degrees and are level between. */
function nodded(head: number, neck: number, chest: number, times: ISign.ITimes): ISign {
  const bent = { "head.flexion": head, "neck.flexion": neck, ...(chest === 0 ? {} : { "chest.flexion": chest }) };
  return { near: { bends: bent }, far: { bends: Object.fromEntries(Object.keys(bent).map((key) => [key, 0])) }, times };
}

/** One hand waits, both meet where it is struck, and both open again. */
function clapped(waits: ISign.IPlace, struck: ISign.IPlace, opens: ISign.IPlace, times: ISign.ITimes, face: ISign["face"] & object): ISign {
  return {
    near: { lead: { fingers: FINGERS.flat, at: opens }, other: { fingers: FINGERS.flat, at: waits } },
    far: { other: { at: struck }, meets: [{ end: "leadPalm", on: "otherPalm", hold: SLANTED }] }, times, face,
  };
}

/** One hand shows a shape at a place. */
function shown(fingers: keyof typeof FINGERS, at: ISign.IPlace, more: Partial<Omit<ISign, "near">> & Pick<ISign.IPose, "bends"> = {}): ISign {
  const { bends, ...others } = more;
  return { near: { lead: { fingers: FINGERS[fingers], at }, ...(bends === undefined ? {} : { bends }) }, times: { arrives: 0.4, lasts: 0.8 }, ...others };
}

/** The hand goes from one place to another and back. */
function swayed(fingers: keyof typeof FINGERS, near: ISign.IPlace, far: ISign.IPlace, times: ISign.ITimes, more: Partial<Omit<ISign, "near" | "far" | "times">> & Pick<ISign.IPose, "bends"> = {}): ISign {
  return { ...shown(fingers, near, more), far: { lead: { at: far } }, times };
}

/** The fingers curl to call somebody, and open again. */
function called(open: ISign.IHand & { readonly at: ISign.IPlace }, curled: ISign.IHand["fingers"] & object, pointing: ISign.IDirection, count: number, cycle: number): ISign {
  return { near: { lead: open }, far: { lead: { fingers: curled, at: { ...open.at, fingers: pointing } } }, times: { arrives: 0.4, count, cycle, lasts: 0 } };
}

const THUMB: ISign.IPlace = { out: 0.24, up: 0.02, ahead: 0.47, fingers: { x: -0.5, y: 0, z: 1 }, palm: { x: -1, y: 0, z: -0.5 } };
const COUNTED: ISign.IPlace = { out: 0.26, up: 0.17, ahead: 0.41, fingers: UP, palm: AHEAD };
const UPWARD = { x: -0.2, y: 1, z: 0 } as const;
const HORNS: readonly [ISign.IPlace, ISign.IPlace] = [
  { out: 0.38, up: 0.43, ahead: 0.31, fingers: { x: 0, y: 1, z: -0.1 }, palm: AHEAD }, { out: 0.38, up: 0.31, ahead: 0.4, fingers: { x: 0, y: 1, z: 0.5 }, palm: { x: 0, y: -0.4, z: 1 } },
];
const ROCKED = { out: 0.38, up: 0.22, ahead: 0.36, fingers: { x: 0, y: 1, z: 0.2 } } as const;
const CLAWED = { fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -0.1, y: 0, z: 1 } } as const;
const CLAWING = { fingers: { x: 0, y: 1, z: 0.7 }, palm: { x: -0.1, y: -0.6, z: 1 } } as const;
const PULLED: ISign.IPlace = { out: 0.36, up: 0, ahead: 0.31, fingers: { x: 0, y: 1, z: 0.35 }, palm: { x: -0.3, y: 0, z: -1 } };
const RAISED: ISign.IPlace = { out: 0.33, up: 0.29, ahead: 0.34, fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.3, y: 0, z: -1 } };
const OPEN = { fingers: { x: 0.2, y: 0.15, z: 1 }, palm: { x: -0.1, y: 1, z: 0 } } as const;
const CLAP: Readonly<Record<"waits" | "struck" | "opens", ISign.IPlace>> = {
  waits: { out: 0.14, up: -0.05, ahead: 0.43, fingers: { x: -0.3, y: 0.7, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } },
  struck: { out: 0.02, up: -0.02, ahead: 0.43, fingers: { x: -0.3, y: 0.7, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } },
  opens: { out: 0.14, up: 0.05, ahead: 0.43, fingers: { x: -0.4, y: 1, z: 0.7 }, palm: { x: -1, y: -0.3, z: 0 } },
};
const HIGH = { fingers: { x: -0.3, y: 1, z: 0.7 } } as const;
const LEANS = { bends: { "head.abduction": -6 } } as const;
const NODS = { bends: { "head.flexion": 6 }, face: FACES.smile } as const;

/**
 * The usual signs by their names. All places, degrees and seconds are chosen.
 *
 * A sign that touches a thing or somebody else is an act of that thing.
 */
export const SIGNS = {
  // The head.
  nod: nodded(9, 5, 0, { arrives: 0.2, count: 1, cycle: 0.4, keep: 0.7, lasts: 0, back: 0.2 }),
  nodThoughtful: nodded(11.5, 6.5, 0, { arrives: 0.225, count: 1, cycle: 0.45, keep: 0.8, lasts: 0, back: 0.225 }),
  nodEmphatic: nodded(11, 6, 3, { arrives: 0.14, count: 2, cycle: 0.28, keep: 0.8, lasts: 0, back: 0.14 }),
  shake: {
    near: { bends: { "head.twist": 10, "neck.twist": 6 } }, far: { bends: { "head.twist": -10, "neck.twist": -6 } }, times: { arrives: 0.125, count: 2, cycle: 0.5, keep: 0.8, lasts: 0, back: 0.125 },
  },
  tilt: { near: { bends: { "head.abduction": -10, "neck.abduction": -4 } }, times: { arrives: 0.35, lasts: 0.8 } },
  liftChin: { near: { bends: { "head.flexion": -10, "neck.flexion": -5 } }, times: { arrives: 0.25, lasts: 0.2, back: 0.2 }, face: { browInnerUp: 0.4, ...pair({ browOuterUp: 0.5 }) } },
  callWithHead: { near: { bends: { "head.flexion": -10, "head.abduction": -10, "head.twist": 10 } }, times: { arrives: 0.25, lasts: 0, back: 0.25 } },

  // A hand that greets, from the forearm beside the shoulder, wide and high, at the ribs, and turned on the spot.
  wave: swayed("eased", { out: 0.4, up: 0.28, ahead: 0.34, fingers: { x: -0.35, y: 1, z: 0.1 }, palm: AHEAD }, { out: 0.55, up: 0.24, ahead: 0.34, fingers: { x: 0.45, y: 1, z: 0.1 }, palm: AHEAD },
    { arrives: 0.5, count: 3, cycle: 0.38, lasts: 0.15 }, { face: FACES.smile }),
  waveWide: swayed("five", { out: 0.28, up: 0.79, ahead: 0.21, fingers: { x: -0.4, y: 1, z: 0.1 }, palm: AHEAD }, { out: 0.66, up: 0.67, ahead: 0.21, fingers: { x: 0.6, y: 1, z: 0.1 }, palm: AHEAD },
    { arrives: 0.5, count: 4, cycle: 0.32, lasts: 0.1 }, { face: FACES.grin }),
  waveSmall: swayed("eased", { out: 0.34, up: 0.02, ahead: 0.36, fingers: { x: -0.2, y: 1, z: 0.4 }, palm: AHEAD }, { out: 0.4, up: 0.02, ahead: 0.36, fingers: { x: 0.3, y: 1, z: 0.4 }, palm: AHEAD },
    { arrives: 0.5, count: 2, cycle: 0.34, lasts: 0.1 }, { face: FACES.smile }),
  waveRoyal: swayed("flat", { out: 0.43, up: 0.28, ahead: 0.31, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.7, y: 0, z: 1 } }, { out: 0.43, up: 0.28, ahead: 0.31, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: 0.7, y: 0, z: 1 } },
    { arrives: 0.5, count: 4, cycle: 0.9, lasts: 0.2 }, { face: FACES.smile }),

  // A hand that is up: stretched, half stretched, by the ear, for a taxi and against somebody.
  raiseHand: shown("flat", { out: 0.33, up: 1.24, ahead: 0.09, fingers: UP, palm: AHEAD }, { times: { arrives: 0.5, lasts: 0.8 } }),
  raiseTired: shown("flat", { out: 0.28, up: 0.93, ahead: 0.19, fingers: UP, palm: AHEAD }, { times: { arrives: 0.5, lasts: 0.8 } }),
  raiseTimid: shown("eased", { from: "head", out: 0.33, up: 0.09, ahead: 0.14, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -0.2, y: 0, z: 1 } }, { times: { arrives: 0.5, lasts: 0.8 } }),
  hail: shown("eased", { out: 0.48, up: 0.95, ahead: 0.66, fingers: { x: 0.3, y: 1, z: 0.8 }, palm: { x: 0, y: -0.6, z: 1 } }, { times: { arrives: 0.5, lasts: 0.8 } }),
  stop: shown("five", { out: 0.31, up: 0.38, ahead: 0.86, fingers: UP, palm: AHEAD }, { times: { arrives: 0.3, lasts: 0.9, back: 0.45 }, face: FACES.stern }),

  // Calls with the palm up, with one finger and with the palm down.
  beckon: called({ fingers: FINGERS.eased, at: { out: 0.24, up: -0.02, ahead: 0.47, fingers: { x: -0.1, y: 0.4, z: 1 }, palm: UPWARD } },
    { ...FINGERS.eased, Index: [60, 70, 35, 4], Middle: [65, 72, 35], Ring: [67, 75, 38], Little: [70, 78, 38, -6] }, { x: -0.1, y: 0.75, z: 1 }, 2, 0.55),
  beckonFinger: called({ fingers: FINGERS.one, at: { out: 0.22, up: 0, ahead: 0.45, fingers: { x: -0.1, y: 0.4, z: 1 }, palm: UPWARD } }, { ...FINGERS.one, Index: [45, 75, 40] }, { x: -0.1, y: 0.58, z: 1 }, 2, 0.5),
  beckonDown: called({ fingers: FINGERS.eased, at: { out: 0.31, up: 0.12, ahead: 0.6, fingers: { x: 0, y: 0.1, z: 1 }, palm: DOWN } },
    { ...FINGERS.eased, Index: [65, 65, 35, 4], Middle: [70, 67, 35], Ring: [72, 70, 38], Little: [75, 73, 38, -6] }, { x: 0, y: -0.35, z: 1 }, 3, 0.45),

  // Signs that stand for a word.
  thumbUp: shown("thumbUp", THUMB, NODS),
  thumbUpHigh: shown("thumbUp", { ...THUMB, from: "head", out: 0, up: 0.57, ahead: 0.09 }, NODS),
  thumbDown: shown("thumbUp", { ...THUMB, out: 0.26, palm: { x: 1, y: 0, z: 0.5 } }, { bends: { "head.flexion": 3 }, face: { ...pair({ browDown: 0.5, mouthFrown: 0.5 }), mouthShrugLower: 0.25 } }),
  ok: {
    near: { lead: { fingers: FINGERS.ring, at: { out: 0.29, up: 0.17, ahead: 0.43, fingers: { x: 0, y: 1, z: 0.15 }, palm: { x: -0.15, y: 0, z: 1 } } }, meets: [{ end: "leadIndexTip", on: "leadThumbTip" }], bends: NODS.bends },
    times: { arrives: 0.4, lasts: 0.8 }, face: FACES.smile,
  },
  victory: shown("victory", { out: 0.29, up: 0.21, ahead: 0.43, fingers: { x: 0, y: 1, z: 0.15 }, palm: AHEAD }, { ...LEANS, face: FACES.grin }),
  victoryAtCheek: shown("victory", { from: "head", out: 0.21, up: 0.07, ahead: 0.22, fingers: { x: -0.25, y: 1, z: 0 }, palm: BACK }, { ...LEANS, face: FACES.grin }),
  horns: swayed("horns", HORNS[0], HORNS[1], { arrives: 0.4, count: 3, cycle: 0.4, lasts: 0.3 }, { face: FACES.grin }),
  hornsHigh: swayed("horns", { ...HORNS[0], from: "head", out: 0.12, up: 0.74, ahead: 0 }, { ...HORNS[1], from: "head", out: 0.12, up: 0.62, ahead: 0.09 }, { arrives: 0.4, count: 3, cycle: 0.4, lasts: 0.3 }, { face: FACES.grin }),
  // The hand rocks about its own length.
  shaka: swayed("shaka", { ...ROCKED, palm: { x: -0.5, y: 0, z: -1 } }, { ...ROCKED, palm: { x: -1, y: 0, z: 0.3 } }, { arrives: 0.4, count: 3, cycle: 0.45, lasts: 0.2 }, { face: FACES.smile }),
  claws: swayed("claw", { out: 0.29, up: 0.14, ahead: 0.38, ...CLAWED }, { out: 0.29, up: 0.05, ahead: 0.47, ...CLAWING }, { arrives: 0.4, count: 1, cycle: 0.5, lasts: 0.6 }, { both: true, bends: { "chest.flexion": 6 }, face: FACES.grin }),
  clawsAtCheeks: swayed("claw", { from: "head", out: 0.29, up: 0.09, ahead: 0.34, ...CLAWED }, { from: "head", out: 0.29, up: 0.02, ahead: 0.41, ...CLAWING }, { arrives: 0.4, count: 1, cycle: 0.5, lasts: 0.6 },
    { both: true, bends: { "chest.flexion": 6 }, face: FACES.grin }),

  // Numbers on the fingers of one hand.
  one: shown("one", COUNTED), two: shown("two", COUNTED), three: shown("three", COUNTED), four: shown("four", COUNTED), five: shown("five", COUNTED),

  // What one does not know, and what one offers.
  shrug: {
    near: { lead: { fingers: FINGERS.eased, at: { out: 0.45, up: -0.05, ahead: 0.42, fingers: { x: 0.6, y: 0.15, z: 1 }, palm: { x: -0.1, y: 1, z: 0 } } }, bends: { "leadShoulder.abduction": 25, "otherShoulder.abduction": 25, "head.abduction": -6 } },
    both: true, times: { arrives: 0.35, lasts: 0.4 }, face: { ...pair({ browOuterUp: 0.4, mouthFrown: 0.35 }), browInnerUp: 0.4, mouthShrugLower: 0.45 },
  },
  openPalms: shown("eased", { out: 0.31, up: -0.02, ahead: 0.52, ...OPEN }, { both: true, times: { arrives: 0.4, lasts: 0.6 } }),
  offerPalm: shown("eased", { out: 0.5, up: -0.45, ahead: 0.52, ...OPEN }, { times: { arrives: 0.4, lasts: 0.6 } }),

  // Applause: polite, warm, once for attention, over the head, and slow from wide arms with nothing kind in it.
  clap: clapped(CLAP.waits, CLAP.struck, CLAP.opens, { arrives: 0.4, count: 5, cycle: 0.45, lasts: 0 }, FACES.smile),
  clapWarmly: clapped({ ...CLAP.waits, ...HIGH, out: 0.17, up: 0.16 }, { ...CLAP.struck, ...HIGH, up: 0.17 }, { ...CLAP.opens, out: 0.17, up: 0.24, fingers: { x: -0.4, y: 1, z: 0.5 } }, { arrives: 0.4, count: 8, cycle: 0.31, lasts: 0 }, FACES.grin),
  clapOnce: clapped({ ...CLAP.waits, ...HIGH, out: 0.17, up: 0.16 }, { ...CLAP.struck, ...HIGH, up: 0.17 }, { ...CLAP.opens, out: 0.17, up: 0.24, fingers: { x: -0.4, y: 1, z: 0.5 } }, { arrives: 0.4, count: 1, cycle: 0.35, lasts: 0 }, FACES.stern),
  clapOverhead: clapped({ ...CLAP.waits, from: "head", out: 0.16, up: 0.52, ahead: 0.09 }, { ...CLAP.struck, from: "head", up: 0.55, ahead: 0.09 }, { ...CLAP.opens, from: "head", out: 0.16, up: 0.57, ahead: 0.09 },
    { arrives: 0.6, count: 5, cycle: 0.45, lasts: 0 }, FACES.smile),
  clapSlowly: clapped({ ...CLAP.waits, out: 0.34, up: 0.02, ahead: 0.45, fingers: { x: -0.1, y: 0.7, z: 1 } }, { ...CLAP.struck, up: 0.05, ahead: 0.45 }, { ...CLAP.opens, out: 0.34, up: 0.14, ahead: 0.45, fingers: { x: -0.1, y: 1, z: 0.7 } },
    { arrives: 0.6, count: 3, cycle: 1.2, lasts: 0 }, FACES.sly),

  // Triumph: a raised fist that is pulled down and driven up again, and both fists over the head.
  pumpFist: swayed("fist", RAISED, PULLED, { arrives: 0.4, count: 1, cycle: 0.45, lasts: 0.3 }, { bends: { "spine.flexion": 4 }, face: FACES.grin }),
  pumpFistHigh: swayed("fist", { ...RAISED, from: "head", out: 0.28, up: 0.74, ahead: 0.09 }, { ...PULLED, out: 0.47, up: 0.4 }, { arrives: 0.4, count: 1, cycle: 0.45, lasts: 0.3 }, { bends: { "spine.flexion": 4 }, face: FACES.grin }),
  cheer: swayed("fist", { out: 0.41, up: 0.88, ahead: 0.12, fingers: UP, palm: { x: -0.5, y: 0, z: 1 } }, { out: 0.47, up: 0.52, ahead: 0.21, fingers: UP, palm: { x: -0.5, y: 0, z: 1 } },
    { arrives: 0.4, count: 2, cycle: 0.38, lasts: 0.5 }, { both: true, bends: { "chest.flexion": -6, "head.flexion": -8 }, face: FACES.grin }),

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
  wardOff: shown("five", { out: 0.3, up: 0.2, ahead: 0.7, fingers: UP, palm: AHEAD }, { both: true, times: { arrives: 0.35, lasts: 0.7, back: 0.7 }, face: FACES.startled }),
  guardFace: {
    near: { lead: { fingers: FINGERS.fist }, meets: [{ end: "leadPalm", on: "leadCheek", clear: 0.08, hold: tilted(60) }, { end: "otherPalm", on: "otherCheek", clear: 0.08, hold: tilted(60) }] },
    both: true, times: { arrives: 0.2, lasts: 0.3, back: 0.4 }, face: FACES.startled,
  },
  struckAside: { near: { bends: { "neck.twist": 10, "head.twist": 14, "head.abduction": -10 } }, times: { arrives: 0.12, lasts: 0.2, back: 0.5 } },
  // The back of the wrist comes up before the chest, and the eyes and the head go to it.
  readWatch: {
    near: { lead: { fingers: FINGERS.eased, at: { out: 0.07, up: 0.02, ahead: 0.47, fingers: { x: -0.9, y: 0.1, z: 0.35 }, palm: { x: 0, y: -0.8, z: 0.6 } } }, bends: { "head.flexion": 18 } },
    times: { arrives: 0.5, lasts: 0.8 }, looks: "leadWrist",
  },
} as const satisfies Record<string, ISign>;
