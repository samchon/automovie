import type { stretchedArm } from "./stretchedArm";

/**
 * A hammer throw's turns by its technique, alike for every body. Authored.
 *
 * The degrees are those from the heel to the ball of the foot and from there to the
 * end of the turn, seen from the start of each turn.
 */
export const HAMMER_TURN = {
  /** The foot turns this far on its heel, and the rest of the whole turn on its ball. */
  onHeel: 156,

  /** The body leads the foot before the free sole lands. */
  bodyAtBall: 316,

  /** The body goes on turning past the release. */
  followed: 36,

  /** Each turn takes this share of the seconds of the one before. */
  quicker: 0.88,

  seconds: { windup: 0.62, heel: 0.38, ball: 0.38, plant: 0.16, recover: 0.68 },

  /** Degrees the body leans in the wind-up, on the heel, on the ball, at the landing and at the end. */
  pitch: { windup: 14, heel: 16, ball: 13, plant: 11, end: 6 },

  /** Degrees the knees bend while both feet bear, on one foot and at the end, and the free leg passing by. */
  knees: { both: 40, pivot: 35, end: 15, free: 70 },
  freeHip: 20,

  /**
   * Both hands ahead of the breastbone on long arms, the wire going out and down from them.
   *
   * @todo Waits for a grip whose held thing swings by its own weight and speed. Then
   *   the hammer finds its way out, and the palms no longer point its wire.
   */
  turning: {
    from: "middle", out: 0, up: -10, stretch: 0.96, palm: { x: 0, y: -1, z: 1 }, fingers: { x: 0, y: 1, z: 1 },
  } satisfies stretchedArm.IPlace,

  /** The hands rise into the release. */
  released: {
    from: "middle", out: 0, up: 25, stretch: 0.99, palm: { x: 0, y: -0.3, z: 1 }, fingers: { x: 0, y: 1, z: 0.3 },
  } satisfies stretchedArm.IPlace,
} as const;
