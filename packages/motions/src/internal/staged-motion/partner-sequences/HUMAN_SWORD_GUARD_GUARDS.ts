import type {
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
} from "@automovie/interface";

/*
 * The guards of blade work: the blade taken from where the hand holds it to a
 * named guard and kept there.
 *
 * A guard is named by where the hilt is held, the tradition-neutral names of
 * the swordplay campaign (decision 8). Its pose is a row of `GUARDS`: the
 * hilt's place from the blade hand's shoulder in arm lengths, the way the blade
 * points and the way its true edge faces, so one row fits every body and every
 * blade. The guard takes at least 0.5 s to set (provisional) and is held
 * `seconds`, 1 s by default
 * (`IAutoMovieMotionHumanSwordGuard.IParams.seconds`). The action ends in the
 * guard: what follows is entered from it. The arm is laid from its entry hold
 * to the guard as one admitted trajectory (`planTracedStrikingBlade`), and the guard
 * admits its hilt stood forward of the row as far as the arm reaches. The arm
 * planner chooses how far, the nearest the row whose trajectory it admits, so a
 * deep trunk gets the hilt before it, and a guard no stand admits is refused
 * as its trajectory is.
 */
/**
 * Each guard: the hilt's place from the blade hand's shoulder in arm lengths,
 * the way the blade points and the way its true edge faces. All provisional,
 * after the figures of Ringeck's gloss of Liechtenauer (vom Tag at the
 * shoulder and overhead, Ochs, Pflug, Alber, Nebenhut) and of the hanging
 * guard. The high guards hold the hilt on the sword side of the head and
 * before it, and the hanging guard well before the face, so the hand and its
 * fingers stay clear of the head and the chest.
 */
export const HUMAN_SWORD_GUARD_GUARDS: Readonly<
  Record<IAutoMovieMotionHumanSwordGuard.Guard, IGUARDSEntryItem>
> = {
  high: {
    hilt: { out: 0.05, up: 0.55, forward: 0.3 },
    point: { out: 0, up: 0.9, forward: -0.4 },
    edge: { out: 0, up: 0, forward: 1 },
  },
  shoulder: {
    hilt: { out: 0, up: 0.05, forward: 0.3 },
    point: { out: 0.1, up: 0.95, forward: -0.3 },
    edge: { out: 0, up: 0, forward: 1 },
  },
  middle: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 },
    point: { out: -0.1, up: 0.45, forward: 0.9 },
    edge: { out: 0, up: -1, forward: 0 },
  },
  low: {
    hilt: { out: -0.15, up: -0.6, forward: 0.35 },
    point: { out: 0, up: -0.55, forward: 0.85 },
    edge: { out: 0, up: -1, forward: 0 },
  },
  ox: {
    hilt: { out: 0.1, up: 0.3, forward: 0.3 },
    point: { out: -0.1, up: -0.1, forward: 1 },
    edge: { out: 0, up: 1, forward: 0 },
  },
  hanging: {
    hilt: { out: 0.15, up: 0.4, forward: 0.55 },
    point: { out: -0.35, up: -0.85, forward: 0.4 },
    edge: { out: 0, up: 1, forward: 0 },
  },
  tail: {
    hilt: { out: 0.15, up: -0.65, forward: 0.1 },
    point: { out: 0.1, up: -0.5, forward: -0.85 },
    edge: { out: 0, up: -1, forward: 0 },
  },
};

/**
 * The record of `IGUARDSEntryItem`'s site.
 */
type IGUARDSEntryItem = {
  hilt: IAutoMovieMotionHumanSword.IParts;
  point: IAutoMovieMotionHumanSword.IParts;
  edge: IAutoMovieMotionHumanSword.IParts;
};
