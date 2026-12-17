import type {
  IAutoMovieMotionHumanStageProp,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One place of a held stage prop, with +X out to the holding hand's side. */
export interface IStagePropKey {
  /** The grip from the holding shoulder, arm lengths. */
  grip: IAutoMovieVector3;

  /** The way from the grip to the mark. */
  axis: IAutoMovieVector3;

  /** The way the prop's upper side faces. */
  roll: IAutoMovieVector3;
}

/** A stage beat with a held prop. */
export interface IStagePropBeat {
  /** The prop's mark that leads when the author names none. */
  mark: string;

  /** Seconds. */
  duration: number;

  /** The trunk's turn toward the holding hand's side, degrees. */
  turn: number;

  /** Whether the stance steps forward with the beat. */
  steps: boolean;

  /** The places the prop passes at even times, the last at the accent. */
  keys: readonly IStagePropKey[];
}

function key(
  grip: readonly [number, number, number],
  axis: readonly [number, number, number],
  roll: readonly [number, number, number] = [0, 1, 0],
): IStagePropKey {
  return {
    grip: { x: grip[0], y: grip[1], z: grip[2] },
    axis: { x: axis[0], y: axis[1], z: axis[2] },
    roll: { x: roll[0], y: roll[1], z: roll[2] },
  };
}

const OFFSET: IStagePropBeat = {
  mark: "face",
  duration: 1.3,
  turn: -8,
  steps: false,
  keys: [
    key([0.2, 0.26, 0.46], [0.3, 0.76, 1]),
    key([0, 0.09, 0.46], [0, 0.26, 1]),
    key([-0.2, -0.08, 0.46], [-0.3, -0.24, 1]),
  ],
};

/**
 * Authored screen blocking for virtual props. The circling silhouettes and the
 * moving stance of the two flourishes follow qiangshu (International Wushu
 * Federation, Taolu).
 */
export const STAGE_PROP_BEATS: Readonly<
  Record<IAutoMovieMotionHumanStageProp["beat"], IStagePropBeat>
> = {
  figureEight: {
    mark: "tip",
    duration: 1.8,
    turn: 12,
    steps: true,
    keys: [
      key([0, -0.12, 0.48], [0, 1, 0.55], [0, 0, 1]),
      key([0.148, 0.01, 0.48], [0.495, 1, 0.389], [0, 0, 1]),
      key([0.21, -0.12, 0.48], [0.7, 1, 0], [0, 0, 1]),
      key([0.148, -0.25, 0.48], [0.495, 1, -0.389], [0, 0, 1]),
      key([0, -0.12, 0.48], [0, 1, -0.55], [0, 0, 1]),
      key([-0.148, 0.01, 0.48], [-0.495, 1, -0.389], [0, 0, 1]),
      key([-0.21, -0.12, 0.48], [-0.7, 1, 0], [0, 0, 1]),
      key([-0.148, -0.25, 0.48], [-0.495, 1, 0.389], [0, 0, 1]),
      key([0, -0.12, 0.48], [0, 1, 0.55], [0, 0, 1]),
    ],
  },
  overheadCircle: {
    mark: "tip",
    duration: 1.9,
    turn: 7,
    steps: false,
    keys: [
      key([0.2, 0.51, 0.36], [1, 0.58, 0]),
      key([0, 0.51, 0.48], [0, 0.58, 1]),
      key([-0.2, 0.51, 0.36], [-1, 0.58, 0]),
      key([0, 0.51, 0.24], [0, 0.58, -1]),
      key([0.2, 0.51, 0.36], [1, 0.58, 0]),
    ],
  },
  block: {
    mark: "face",
    duration: 1.05,
    turn: -10,
    steps: false,
    keys: [
      key([0, 0.02, 0.36], [-0.17, 0, 1]),
      key([-0.18, 0.02, 0.53], [0, 0, 1]),
    ],
  },
  yield: {
    mark: "face",
    duration: 1.1,
    turn: 15,
    steps: false,
    keys: [
      key([0, 0, 0.54], [0, 0, 1]),
      key([0.15, -0.13, 0.29], [0.25, 0.14, 1]),
    ],
  },
  boss: {
    mark: "boss",
    duration: 1.05,
    turn: -8,
    steps: true,
    keys: [
      key([-0.04, -0.11, 0.34], [0, 0.04, 1]),
      key([-0.04, -0.11, 0.5], [0, 0.04, 1]),
    ],
  },
  rim: {
    mark: "rim",
    duration: 1.35,
    turn: -16,
    steps: true,
    keys: [
      key([0.23, -0.11, 0.46], [0.72, 0.23, 1]),
      key([-0.15, 0.02, 0.46], [-0.13, 0.23, 1]),
    ],
  },
  offset: OFFSET,
  linked: { ...OFFSET, mark: "link" },
};
