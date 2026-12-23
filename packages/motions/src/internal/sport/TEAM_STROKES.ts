import type { IAutoMovieMotionHumanBallSport, IAutoMovieVector3 } from "@automovie/interface";

import type { stretchedArm } from "./stretchedArm";

/** The team ball skills that bring their own form. */
export type TeamStroke = Exclude<
  IAutoMovieMotionHumanBallSport.Kind,
  "ready" | "dribbleRelease" | "chestPass" | "highHandContest"
>;

/** Where one hand is as the stroke is set, at the ball and at its end. */
export interface ITeamArm {
  /** Whether the elbow is held out at shoulder height or hangs by the side. */
  readonly elbow: "out" | "down";

  /** Set for the stroke. */
  readonly ready: ITeamPlace;

  /** At the ball. */
  readonly stroke: ITeamPlace;

  /** The end of the follow-through. The hand stays at the ball's place when absent. */
  readonly finish?: ITeamPlace;
}

/** A place in shares of the performer's own arm. */
export interface ITeamPlace extends Omit<stretchedArm.IPlace, "beside"> {
  /** The palm lies on its side of the ball, or a head's radius out when no ball is held. */
  readonly beside?: true;
}

/** One team ball skill, as its technique is taught. */
export interface ITeamMove {
  /** The hand that plays the ball. Both hands do the same when `other` is `same`. */
  readonly hand: ITeamArm;

  /** The other hand, which stays free when absent. */
  readonly other?: ITeamArm | "same";

  /** Degrees both knees bend as the stroke is set, and at the ball. */
  readonly knees: readonly [ready: number, stroke: number];

  /** Degrees the body tilts forward as the stroke is set, and at the ball. */
  readonly pitch: readonly [ready: number, stroke: number];

  /**
   * Degrees the shoulders turn toward the playing hand before the stroke, and past the
   * front after it; no turn when absent.
   */
  readonly turn?: readonly [back: number, through: number];

  /** The skill's own pace. */
  readonly seconds: ITeamSeconds;
}

/** The pace of a team ball skill, seconds. */
export interface ITeamSeconds {
  /**
   * From the stand to the set.
   *
   * @exclusiveMinimum 0
   */
  readonly gather: number;

  /**
   * The set held.
   *
   * @minimum 0
   */
  readonly pause: number;

  /**
   * From the set to the ball, or down with a dribbled one.
   *
   * @exclusiveMinimum 0
   */
  readonly attack: number;

  /**
   * From the ball to the end of the follow-through, or up again to a dribbled one.
   *
   * @exclusiveMinimum 0
   */
  readonly follow: number;

  /**
   * The follow-through held.
   *
   * @minimum 0
   */
  readonly hold: number;

  /**
   * Back to the stand.
   *
   * @exclusiveMinimum 0
   */
  readonly recover: number;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Toward the other hand, as the left palm sees it. */
const IN: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const FORWARD_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 1 };

/** The hand that hits over the head: back beside the ear, over the head, then down ahead. */
const HIT: ITeamArm = {
  elbow: "out",
  ready: { out: 100, up: 50, stretch: 0.6, palm: AHEAD, fingers: UP },
  stroke: { out: 0, up: 65, stretch: 0.95, palm: AHEAD, fingers: UP },
  finish: { out: -10, up: -10, stretch: 0.8, palm: DOWN, fingers: AHEAD },
};

/** Both forearms make one platform, palm on palm, which lifts at the ball. */
const DIG: ITeamMove = {
  hand: {
    elbow: "down",
    ready: { from: "middle", out: 0, up: -45, stretch: 0.95, palm: IN, fingers: AHEAD },
    stroke: { from: "middle", out: 0, up: -30, stretch: 0.95, palm: IN, fingers: AHEAD },
  },
  other: "same", knees: [65, 60], pitch: [25, 20],
  seconds: { gather: 0.5, pause: 0.05, attack: 0.25, follow: 0.2, hold: 0.2, recover: 0.8 },
};

/** Open hands over the brow push up as the legs stretch. */
const SET: ITeamMove = {
  hand: {
    elbow: "out",
    ready: {
      from: "middle", out: 15, up: 60, stretch: 0.7,
      palm: { x: -0.5, y: 1, z: 1 }, fingers: { x: 0.5, y: 1, z: -1 },
    },
    stroke: {
      from: "middle", out: 15, up: 65, stretch: 0.95,
      palm: { x: -0.5, y: 1, z: 1 }, fingers: { x: 0.5, y: 1, z: -1 },
    },
  },
  other: "same", knees: [40, 5], pitch: [5, 0],
  seconds: { gather: 0.5, pause: 0.05, attack: 0.25, follow: 0.2, hold: 0.2, recover: 0.8 },
};

/**
 * The team ball skills. What makes each the one its name says is where the hands meet or
 * leave the ball, the way they come to it and the way the palms face. The numbers are
 * authored form: directions from the shoulders in degrees and shares of the performer's
 * own arm.
 */
export const TEAM_STROKES: Readonly<Record<TeamStroke, ITeamMove>> = {
  /** One palm presses the ball to the floor and comes up with it. */
  dribble: {
    hand: {
      elbow: "down",
      ready: { out: 10, up: -40, stretch: 0.65, palm: DOWN, fingers: AHEAD },
      stroke: { out: 10, up: -60, stretch: 0.85, palm: DOWN, fingers: AHEAD },
    },
    knees: [40, 40], pitch: [10, 10],
    seconds: { gather: 0.5, pause: 0.1, attack: 0.25, follow: 0.25, hold: 0.2, recover: 0.8 },
  },
  dig: DIG,
  volleyballReceive: DIG,
  set: SET,
  volleyballSet: SET,
  /** From behind the head with both hands, over it and ahead, as the arched body comes forward. */
  throwIn: {
    hand: {
      elbow: "out",
      ready: { from: "middle", out: 0, up: 130, stretch: 0.65, beside: true, palm: IN, fingers: UP },
      stroke: { from: "middle", out: 0, up: 60, stretch: 0.95, beside: true, palm: IN, fingers: UP },
      finish: { from: "middle", out: 5, up: 20, stretch: 0.9, beside: true, palm: IN, fingers: FORWARD_UP },
    },
    other: "same", knees: [25, 10], pitch: [-10, 15],
    seconds: { gather: 0.7, pause: 0.05, attack: 0.35, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
  /** From the chest ahead and down to the floor. */
  bouncePass: {
    hand: {
      elbow: "down",
      ready: { from: "middle", out: 0, up: -20, stretch: 0.45, beside: true, palm: IN, fingers: FORWARD_UP },
      stroke: { from: "middle", out: 0, up: -25, stretch: 0.9, beside: true, palm: IN, fingers: FORWARD_UP },
      finish: { from: "middle", out: 5, up: -30, stretch: 0.95, beside: true, palm: IN, fingers: AHEAD },
    },
    other: "same", knees: [40, 20], pitch: [10, 10],
    seconds: { gather: 0.5, pause: 0.05, attack: 0.25, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
  /** From the brow up and ahead as the legs stretch. */
  setShot: {
    hand: {
      elbow: "down",
      ready: { from: "middle", out: 0, up: 20, stretch: 0.5, beside: true, palm: IN, fingers: UP },
      stroke: { from: "middle", out: 0, up: 65, stretch: 0.9, beside: true, palm: IN, fingers: UP },
      finish: { from: "middle", out: 5, up: 65, stretch: 0.95, beside: true, palm: AHEAD, fingers: UP },
    },
    other: "same", knees: [40, 0], pitch: [6, 0],
    seconds: { gather: 0.5, pause: 0.05, attack: 0.35, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
  /** From back beyond the turned shoulder, over it and across the body. */
  handballThrow: {
    hand: {
      elbow: "out",
      ready: { out: 100, up: 40, stretch: 0.8, palm: AHEAD, fingers: UP },
      stroke: { out: 20, up: 45, stretch: 0.9, palm: AHEAD, fingers: UP },
      finish: { out: -10, up: -10, stretch: 0.9, palm: DOWN, fingers: AHEAD },
    },
    knees: [40, 20], pitch: [0, 12], turn: [40, 20],
    seconds: { gather: 0.5, pause: 0.05, attack: 0.22, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
  /** The other hand holds the ball out and gives way as this one hits over the head. */
  volleyballServe: {
    hand: HIT,
    other: {
      elbow: "out",
      ready: { out: 0, up: 45, stretch: 0.9, palm: UP, fingers: AHEAD },
      stroke: { out: 10, up: -40, stretch: 0.6, palm: DOWN, fingers: AHEAD },
    },
    knees: [40, 10], pitch: [0, 8], turn: [35, 15],
    seconds: { gather: 0.5, pause: 0.05, attack: 0.25, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
  /** The other hand points at the ball and falls as this one drives it down. */
  volleyballSpike: {
    hand: HIT,
    other: {
      elbow: "out",
      ready: { out: 0, up: 60, stretch: 0.9, palm: AHEAD, fingers: UP },
      stroke: { out: 10, up: -30, stretch: 0.6, palm: DOWN, fingers: AHEAD },
    },
    knees: [40, 10], pitch: [-8, 12], turn: [35, 15],
    seconds: { gather: 0.5, pause: 0.05, attack: 0.2, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
  /** Both hands rise from the shoulders to a wall over the head. */
  volleyballBlock: {
    hand: {
      elbow: "out",
      ready: { out: 0, up: 20, stretch: 0.5, palm: AHEAD, fingers: UP },
      stroke: { out: 0, up: 75, stretch: 0.95, palm: AHEAD, fingers: UP },
    },
    other: "same", knees: [40, 0], pitch: [5, 0],
    seconds: { gather: 0.5, pause: 0.05, attack: 0.25, follow: 0.2, hold: 0.2, recover: 0.8 },
  },
};
