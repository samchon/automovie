import type {
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { stretchedArm } from "./stretchedArm";

/** One arm of a form: how the elbow is carried and where the hand is. */
export interface IMartialArm {
  /** Held through the whole form, so that one arm keeps one carriage. */
  readonly elbow: stretchedArm.IProps["elbow"];

  /** The hand's place at each beat. */
  readonly places: readonly stretchedArm.IPlace[];
}

/** The body at one beat of a form. */
export interface IMartialBeat {
  /** Degrees the knee of the stepping leg and that of the standing leg are bent. */
  readonly knees: readonly [lead: number, rear: number];

  /** Degrees the body tilts forward. */
  readonly pitch: number;

  /** Degrees the body turns its front away from the stepping foot's side; square when absent. */
  readonly blade?: number;

  /** Seconds from the beat before. The first beat takes the seconds of the step. */
  readonly seconds: number;
}

/** One martial form on any body: its step, its beats and its pace. */
export interface IMartialForm {
  /** Where the stepping sole lands from the standing one. */
  readonly step: {
    /** Half shoulder widths out to its own side. */
    readonly out: number;

    /** Lengths of the performer's thigh ahead; behind when negative. */
    readonly ahead: number;

    /** Degrees the toes turn out; straight ahead when absent. */
    readonly toes?: number;
  };

  /** The stepping leg at the middle of its way, which clears the floor. */
  readonly raised: {
    readonly hip: IAutoMovieMotionHumanPose.IJointShape;
    readonly knee: number;
  };

  readonly hands: "fist" | "flat";
  readonly lead: IMartialArm;
  readonly rear: IMartialArm;
  readonly beats: readonly IMartialBeat[];

  readonly seconds: {
    /** The weight goes over the standing foot. */
    readonly shift: number;

    /** The foot leaves and lands, both out and back. */
    readonly step: number;

    /** The body comes to rest on both feet. */
    readonly settle: number;
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Toward the other hand, as the left palm sees it. */
const IN: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** The fist drawn back to the waist with the palm up. */
const CHAMBER: stretchedArm.IPlace = { out: 5, up: -70, stretch: 0.5, palm: UP, fingers: AHEAD };

/** The fist straight ahead on the midline at the height of the chest, palm down. */
const PUNCH: stretchedArm.IPlace = { out: -10, up: -6, stretch: 0.98, palm: DOWN, fingers: AHEAD };

/** Both open palms ahead of the chest, before a push and at its end. */
const GATHERED: stretchedArm.IPlace = { out: 0, up: -20, stretch: 0.45, palm: AHEAD, fingers: UP };
const PUSHED: stretchedArm.IPlace = { out: -5, up: -5, stretch: 0.92, palm: AHEAD, fingers: UP };

const STEPPING: IMartialForm["raised"] = { hip: { flexion: 30 }, knee: 45 };
const BRISK: IMartialForm["seconds"] = { shift: 0.25, step: 0.4, settle: 0.25 };
const QUICK: IMartialForm["seconds"] = { shift: 0.15, step: 0.3, settle: 0.2 };

/** The seconds of a slow form, one even flow without a stop. */
const SLOW: IMartialForm["seconds"] = { shift: 1.5, step: 1.8, settle: 1.5 };

const HORSE: Omit<IMartialForm, "lead" | "rear"> = {
  step: { out: 4, ahead: 0 }, raised: STEPPING, hands: "fist", seconds: BRISK,
  beats: [{ knees: [60, 60], pitch: 4, seconds: 0 }],
};

/**
 * The martial forms, each stepped out from a quiet stand and back to it.
 *
 * Distances are shares of the performer and angles are degrees, so that the same form is
 * played by every body. The arts name these stances and hands without agreeing on one
 * measure; the numbers are authored form.
 *
 * @see https://doi.org/10.1016/j.jelekin.2011.09.007 A choku-zuki within 400 ms.
 */
export const MARTIAL_FORMS: Readonly<Record<IAutoMovieMotionHumanMartialArt.Kind, IMartialForm>> = {
  horseStance: {
    ...HORSE,
    lead: { elbow: "back", places: [CHAMBER] },
    rear: { elbow: "back", places: [CHAMBER] },
  },
  // The second place is the punch. The arms take turns at it.
  chokuZuki: {
    ...HORSE,
    lead: { elbow: "back", places: [CHAMBER, PUNCH] },
    rear: { elbow: "back", places: [CHAMBER, PUNCH] },
    beats: [
      { knees: [60, 60], pitch: 4, seconds: 0 },
      { knees: [60, 60], pitch: 4, seconds: 0.2 },
    ],
  },
  taiChiPush: {
    step: { out: 2, ahead: 1.45 }, raised: { hip: { flexion: 35 }, knee: 35 }, hands: "flat", seconds: SLOW,
    lead: { elbow: "down", places: [GATHERED, PUSHED, GATHERED] },
    rear: { elbow: "down", places: [GATHERED, PUSHED, GATHERED] },
    beats: [
      { knees: [20, 50], pitch: 2, seconds: 0 },
      { knees: [50, 15], pitch: 5, seconds: 3 },
      { knees: [20, 50], pitch: 2, seconds: 3 },
    ],
  },
  frontStance: {
    step: { out: 2, ahead: 1.55 }, raised: STEPPING, hands: "fist", seconds: BRISK,
    lead: { elbow: "back", places: [CHAMBER] },
    rear: { elbow: "back", places: [CHAMBER] },
    beats: [{ knees: [62, 8], pitch: 2, seconds: 0 }],
  },
  wingChunStance: {
    step: { out: 1.5, ahead: 0.6 }, raised: STEPPING, hands: "flat", seconds: BRISK,
    // One hand asks ahead on the midline and the other guards behind its elbow.
    lead: { elbow: "down", places: [{ out: -14, up: 0, stretch: 0.8, palm: IN, fingers: { x: 0, y: 0.5, z: 1 } }] },
    rear: { elbow: "down", places: [{ out: -25, up: -5, stretch: 0.48, palm: IN, fingers: { x: 0, y: 1, z: 0.4 } }] },
    beats: [{ knees: [28, 32], pitch: 0, seconds: 0 }],
  },
  karateStanceTransfer: {
    step: { out: 2, ahead: 1.55 }, raised: STEPPING, hands: "fist", seconds: BRISK,
    // A low block over the front knee, a block at chest height from the back stance, then the other fist's punch.
    lead: { elbow: "back", places: [
      { out: 0, up: -48, stretch: 0.96, palm: DOWN, fingers: { x: 0, y: -1, z: 1 } },
      { out: 30, up: 0, stretch: 0.68, palm: IN, fingers: UP },
      CHAMBER,
    ] },
    rear: { elbow: "back", places: [CHAMBER, CHAMBER, PUNCH] },
    beats: [
      { knees: [62, 8], pitch: 2, seconds: 0 },
      { knees: [15, 65], pitch: 0, blade: 35, seconds: 0.5 },
      { knees: [62, 8], pitch: 2, seconds: 0.45 },
    ],
  },
  taiChiTransfer: {
    step: { out: 2, ahead: 1.45 }, raised: { hip: { flexion: 35 }, knee: 35 }, hands: "flat", seconds: SLOW,
    // The palms rest low, ward off before the chest as the weight goes ahead and draw down again.
    lead: { elbow: "down", places: [
      { out: 0, up: -50, stretch: 0.6, palm: DOWN, fingers: AHEAD },
      { out: -30, up: -5, stretch: 0.65, palm: { x: 0, y: 0, z: -1 }, fingers: IN },
      { out: 0, up: -50, stretch: 0.6, palm: DOWN, fingers: AHEAD },
    ] },
    rear: { elbow: "down", places: [
      { out: 0, up: -50, stretch: 0.6, palm: DOWN, fingers: AHEAD },
      { out: -20, up: -15, stretch: 0.6, palm: AHEAD, fingers: UP },
      { out: 0, up: -50, stretch: 0.6, palm: DOWN, fingers: AHEAD },
    ] },
    beats: [
      { knees: [20, 50], pitch: 2, seconds: 0 },
      { knees: [50, 15], pitch: 4, seconds: 3 },
      { knees: [20, 50], pitch: 2, seconds: 3 },
    ],
  },
  taekwondoStanceReset: {
    step: { out: 0.8, ahead: 1 }, raised: STEPPING, hands: "fist", seconds: QUICK,
    // The front arm hangs low toward the opponent and the other guards the ribs.
    lead: { elbow: "down", places: [
      { out: 0, up: -35, stretch: 0.7, palm: IN, fingers: AHEAD },
      { out: 35, up: -40, stretch: 0.75, palm: IN, fingers: AHEAD },
      { out: 35, up: -40, stretch: 0.75, palm: IN, fingers: AHEAD },
    ] },
    rear: { elbow: "down", places: [
      { out: -10, up: -15, stretch: 0.45, palm: IN, fingers: { x: 0, y: 1, z: 1 } },
      { out: -20, up: -15, stretch: 0.45, palm: IN, fingers: { x: 0, y: 1, z: 1 } },
      { out: -20, up: -15, stretch: 0.45, palm: IN, fingers: { x: 0, y: 1, z: 1 } },
    ] },
    beats: [
      { knees: [25, 25], pitch: 0, seconds: 0 },
      { knees: [32, 32], pitch: 0, blade: 35, seconds: 0.25 },
      { knees: [16, 18], pitch: 0, blade: 35, seconds: 0.25 },
    ],
  },
  muayThaiStanceReset: {
    step: { out: 2.6, ahead: 0.8 }, raised: STEPPING, hands: "fist", seconds: QUICK,
    // Both fists are up beside the brows, the front one farther out.
    lead: { elbow: "down", places: [
      { out: 0, up: 30, stretch: 0.6, palm: IN, fingers: UP },
      { out: 0, up: 34, stretch: 0.56, palm: IN, fingers: UP },
      { out: 0, up: 30, stretch: 0.6, palm: IN, fingers: UP },
    ] },
    rear: { elbow: "down", places: [
      { out: -5, up: 38, stretch: 0.45, palm: IN, fingers: UP },
      { out: -5, up: 38, stretch: 0.45, palm: IN, fingers: UP },
      { out: -5, up: 38, stretch: 0.45, palm: IN, fingers: UP },
    ] },
    beats: [
      { knees: [25, 28], pitch: 4, blade: 10, seconds: 0 },
      { knees: [18, 42], pitch: 4, blade: 10, seconds: 0.3 },
      { knees: [25, 28], pitch: 4, blade: 10, seconds: 0.3 },
    ],
  },
  capoeiraGinga: {
    step: { out: 1, ahead: -1.4 }, raised: STEPPING, hands: "flat", seconds: { shift: 0.25, step: 0.5, settle: 0.25 },
    // The arm over the foot that goes back guards the face and the other one swings back.
    lead: { elbow: "down", places: [
      { out: -15, up: 12, stretch: 0.55, palm: AHEAD, fingers: { x: -1, y: 1, z: 0 } },
      { out: -20, up: 12, stretch: 0.5, palm: AHEAD, fingers: { x: -1, y: 1, z: 0 } },
      { out: -15, up: 12, stretch: 0.55, palm: AHEAD, fingers: { x: -1, y: 1, z: 0 } },
    ] },
    rear: { elbow: "back", places: [
      { out: 40, up: -60, stretch: 0.85, palm: IN, fingers: DOWN },
      { out: 60, up: -50, stretch: 0.9, palm: IN, fingers: DOWN },
      { out: 40, up: -60, stretch: 0.85, palm: IN, fingers: DOWN },
    ] },
    beats: [
      { knees: [35, 65], pitch: 18, seconds: 0 },
      { knees: [45, 80], pitch: 24, seconds: 0.3 },
      { knees: [35, 60], pitch: 15, seconds: 0.3 },
    ],
  },
  sumoShiko: {
    step: { out: 5, ahead: 0, toes: 40 }, raised: { hip: { flexion: 15, abduction: 70 }, knee: 15 }, hands: "flat",
    seconds: { shift: 0.8, step: 1.6, settle: 0.6 },
    // The palms are over the knees, the fingers turned in.
    lead: { elbow: "out", places: [
      { out: 20, up: -60, stretch: 0.92, palm: DOWN, fingers: IN },
      { out: 20, up: -60, stretch: 0.88, palm: DOWN, fingers: IN },
      { out: 20, up: -60, stretch: 0.92, palm: DOWN, fingers: IN },
    ] },
    rear: { elbow: "out", places: [
      { out: 20, up: -60, stretch: 0.92, palm: DOWN, fingers: IN },
      { out: 20, up: -60, stretch: 0.88, palm: DOWN, fingers: IN },
      { out: 20, up: -60, stretch: 0.92, palm: DOWN, fingers: IN },
    ] },
    beats: [
      { knees: [75, 75], pitch: 12, seconds: 0 },
      { knees: [100, 100], pitch: 15, seconds: 0.6 },
      { knees: [75, 75], pitch: 12, seconds: 0.6 },
    ],
  },
};
