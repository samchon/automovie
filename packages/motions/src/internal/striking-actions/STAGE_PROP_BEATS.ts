import type {
  IAutoMovieMotionHumanReachCourseStage,
  IAutoMovieMotionHumanStageProp,
} from "@automovie/interface";

/** A stage beat with a held prop, with +X out to the holding hand's side. */
export interface IStagePropBeat {
  /** The prop's mark that leads when the author names none. */
  mark: string;

  /** Seconds. */
  duration: number;

  /** The trunk's turn toward the holding hand's side, degrees. */
  turn: number;

  /** Whether the stance steps forward with the beat. */
  steps: boolean;

  /** The grip's path from the holding shoulder, arm lengths. */
  grip: IAutoMovieMotionHumanReachCourseStage.IVector;

  /** The way from the grip to the mark along the path. */
  axis: IAutoMovieMotionHumanReachCourseStage.IVector;

  /** The way the prop's upper side faces. */
  roll: IAutoMovieMotionHumanReachCourseStage.IVector;
}

const UPWARD: IAutoMovieMotionHumanReachCourseStage.IVector = {
  x: 0,
  y: 1,
  z: 0,
};

/** One full circle, as its sine and its cosine. */
function circle(
  amplitude: number,
  phase: 0 | 90,
  from: number = 0,
): IAutoMovieMotionHumanReachCourseStage.ICurve {
  return { from, waves: [{ amplitude, turns: 1, phase }] };
}

/** Half a circle's cosine, from one side to the other. */
function crossing(
  amplitude: number,
): IAutoMovieMotionHumanReachCourseStage.ICurve {
  return { from: 0, waves: [{ amplitude, turns: 0.5, phase: 90 }] };
}

const OFFSET: IStagePropBeat = {
  mark: "face",
  duration: 1.3,
  turn: -8,
  steps: false,
  grip: { x: crossing(0.2), y: { from: 0.26, to: -0.08 }, z: 0.46 },
  axis: { x: crossing(0.3), y: { from: 0.76, to: -0.24 }, z: 1 },
  roll: UPWARD,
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
    grip: {
      x: circle(0.21, 0),
      y: { from: -0.12, waves: [{ amplitude: 0.13, turns: 2 }] },
      z: 0.48,
    },
    axis: { x: circle(0.7, 0), y: 1, z: circle(0.55, 90) },
    roll: { x: 0, y: 0, z: 1 },
  },
  overheadCircle: {
    mark: "tip",
    duration: 1.9,
    turn: 7,
    steps: false,
    grip: { x: circle(0.2, 90), y: 0.51, z: circle(0.12, 0, 0.36) },
    axis: { x: circle(1, 90), y: 0.58, z: circle(1, 0) },
    roll: UPWARD,
  },
  block: {
    mark: "face",
    duration: 1.05,
    turn: -10,
    steps: false,
    grip: { x: { from: 0, to: -0.18 }, y: 0.02, z: { from: 0.36, to: 0.53 } },
    axis: { x: { from: -0.17, to: 0 }, y: 0, z: 1 },
    roll: UPWARD,
  },
  yield: {
    mark: "face",
    duration: 1.1,
    turn: 15,
    steps: false,
    grip: {
      x: { from: 0, to: 0.15 },
      y: { from: 0, to: -0.13 },
      z: { from: 0.54, to: 0.29 },
    },
    axis: { x: { from: 0, to: 0.25 }, y: { from: 0, to: 0.14 }, z: 1 },
    roll: UPWARD,
  },
  boss: {
    mark: "boss",
    duration: 1.05,
    turn: -8,
    steps: true,
    grip: { x: -0.04, y: -0.11, z: { from: 0.34, to: 0.5 } },
    axis: { x: 0, y: 0.04, z: 1 },
    roll: UPWARD,
  },
  rim: {
    mark: "rim",
    duration: 1.35,
    turn: -16,
    steps: true,
    grip: {
      x: { from: 0.23, to: -0.15 },
      y: { from: -0.11, to: 0.02 },
      z: 0.46,
    },
    axis: { x: { from: 0.72, to: -0.13 }, y: 0.23, z: 1 },
    roll: UPWARD,
  },
  offset: OFFSET,
  linked: { ...OFFSET, mark: "link" },
};
