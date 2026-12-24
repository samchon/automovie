import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IThrowForm } from "./IThrowForm";
import type { ThrowStyle } from "./ThrowStyle";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BACK: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

/**
 * The throws by the way of the hand: directions from the shoulder, shares of the arm and
 * angles, so they hold for every body. Authored.
 */
export const THROW_FORMS: Readonly<Record<ThrowStyle, IThrowForm>> = {
  overarm: {
    windup: [{
      // The elbow out at the shoulder's height, the hand cocked behind the head.
      at: "back", seconds: 0.4,
      place: { out: 125, up: 35, stretch: 0.62, palm: { x: 0, y: 1, z: 0.6 }, fingers: { x: 0, y: 0.6, z: -1 } },
    }],
    release: { out: 12, up: 32, stretch: 0.9, palm: { x: 0, y: -0.2, z: 1 }, fingers: UP },
    deliver: 0.22, recover: 0.4, follow: 0.9, elevation: 20, turn: [35, 20],
  },
  underarm: {
    windup: [{
      at: "back", seconds: 0.34,
      place: { out: 172, up: -45, stretch: 0.92, palm: { x: 0, y: -0.7, z: 0.7 }, fingers: { x: 0, y: -0.7, z: -0.7 } },
    }],
    // The arm swings about the shoulder, so the hand rises along the flight here.
    release: { out: 0, up: -50, stretch: 0.92, palm: { x: 0, y: 0.8, z: 0.6 }, fingers: { x: 0, y: -0.6, z: 0.8 } },
    deliver: 0.26, recover: 0.4, follow: 0.8, elevation: 40, turn: [12, 8],
  },
  toss: {
    windup: [{
      at: "back", seconds: 0.3,
      place: { out: 5, up: -62, stretch: 0.72, palm: UP, fingers: AHEAD },
    }],
    release: { out: 0, up: -24, stretch: 0.76, palm: UP, fingers: AHEAD },
    deliver: 0.2, recover: 0.4, follow: 0.4, elevation: 50, turn: [0, 0],
  },
  /**
   * @todo Waits for a reach that runs through several places without a rest at each. Then
   *   the circle is one course of these places, and the hand no longer halts on its way.
   */
  windmill: {
    windup: [
      { at: "front", seconds: 0.18, place: { out: 5, up: 5, stretch: 0.95, palm: DOWN, fingers: AHEAD } },
      { at: "top", seconds: 0.14, place: { out: 10, up: 84, stretch: 0.95, palm: AHEAD, fingers: UP } },
      { at: "back", seconds: 0.13, place: { out: 165, up: 5, stretch: 0.95, palm: UP, fingers: BACK } },
    ],
    release: { out: 4, up: -76, stretch: 0.94, palm: AHEAD, fingers: DOWN },
    deliver: 0.12, recover: 0.4, follow: 0.8, elevation: 12, turn: [45, 25], stride: 0.75,
  },
};
