import type {
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
} from "@automovie/interface";

/**
 * Each guard: the hilt's place from the blade hand's shoulder in arm lengths, the
 * way the blade points and the way its true edge faces. All provisional, after
 * the figures of Ringeck's gloss of Liechtenauer (vom Tag at the shoulder and
 * overhead, Ochs, Pflug, Alber, Nebenhut) and of the hanging guard.
 */
export const BLADE_GUARDS: Readonly<
  Record<
    IAutoMovieMotionHumanSwordGuard.Guard,
    Readonly<Record<"hilt" | "point" | "edge", IAutoMovieMotionHumanSword.IParts>>
  >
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
