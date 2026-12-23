import type { AutoMovieMotionHumanRacketStroke } from "@automovie/interface";

import type { IRacketMove } from "./IRacketMove";

/**
 * The strokes of the racket sports. What makes each the one its name says is where the ball
 * is met, the way the racket comes to it and the way the strings face: high overhead out of
 * a racket dropped behind the back, beside the body from low to high, across the body with
 * the back of the hand first, or low at the end of a lunge. The numbers are authored form
 * in shares of the performer's own arm and leg.
 */
export const RACKET_STROKES: Readonly<Record<AutoMovieMotionHumanRacketStroke, IRacketMove>> = {
  /** Up from behind the back to a straight arm overhead, and down across the body. */
  tennisServe: {
    ready: { hand: [0.45, 0.35, -0.2], head: [0.1, 1, 0.1], palm: [0, 0, 1] },
    back: { hand: [0.3, 0.25, -0.35], head: [0.1, -1, -0.2], palm: [1, 0, 0] },
    contact: { hand: [0.12, 0.9, 0.2], head: [-0.1, 1, 0.15], palm: [0, -0.1, 1] },
    finish: { hand: [-0.7, -0.45, 0.4], head: [-0.6, -0.8, -0.2], palm: [-0.5, 0.2, -0.8] },
    turn: [45, 30], bow: 10, knees: [60, 10],
    seconds: { set: 0.8, back: 0.25, swing: 0.36, hold: 0.1, recover: 0.6 },
  },
  /** From low behind to the ball beside the front hip, and up over the other shoulder. */
  tennisForehand: {
    ready: { hand: [0.7, 0, -0.3], head: [0.2, 0.95, -0.3], palm: [0.9, 0, 0.4] },
    back: { hand: [0.65, -0.55, -0.4], head: [0.3, -0.3, -0.9], palm: [0.9, -0.4, 0.2] },
    contact: { hand: [0.6, -0.35, 0.55], head: [1, -0.05, 0.1], palm: [0, -0.05, 1] },
    finish: { hand: [-0.55, 0.2, 0.4], head: [-0.4, 0.3, -0.85], palm: [-0.9, -0.2, 0.3] },
    turn: [45, 30], bow: 5, knees: [40, 25],
    step: { foot: "other", ahead: 0.35 },
    seconds: { set: 0.6, back: 0.2, swing: 0.4, hold: 0.1, recover: 0.6 },
  },
  /** With one hand from the other hip, the back of the hand first, and up on the racket's side. */
  tennisBackhand: {
    ready: { hand: [-0.6, 0, 0.3], head: [-0.2, 0.95, -0.3], palm: [0.3, 0, -0.95] },
    back: { hand: [-0.6, -0.55, 0.2], head: [-0.5, -0.2, -0.8], palm: [0.85, 0, -0.5] },
    contact: { hand: [-0.05, -0.35, 0.8], head: [-1, 0.05, 0.1], palm: [0, 0.03, -1] },
    finish: { hand: [0.6, 0.35, 0.55], head: [0.3, 0.9, 0.3], palm: [-0.9, 0.3, -0.2] },
    turn: [-45, -10], bow: 5, knees: [40, 25],
    step: { foot: "racket", ahead: 0.35 },
    seconds: { set: 0.6, back: 0.2, swing: 0.4, hold: 0.1, recover: 0.6 },
  },
  /** A short block before the body with the racket's head up. */
  tennisVolley: {
    ready: { hand: [0.45, 0.05, 0.35], head: [0.3, 0.95, 0], palm: [0.2, 0.1, 1] },
    back: { hand: [0.5, 0.1, 0.25], head: [0.4, 0.9, -0.1], palm: [0.3, 0.15, 0.95] },
    contact: { hand: [0.45, 0, 0.65], head: [0.7, 0.7, 0], palm: [0, 0.12, 1] },
    finish: { hand: [0.35, -0.12, 0.85], head: [0.6, 0.75, 0.2], palm: [-0.1, 0.3, 1] },
    turn: [20, 0], bow: 5, knees: [35, 30],
    step: { foot: "other", ahead: 0.35 },
    seconds: { set: 0.35, back: 0.12, swing: 0.3, hold: 0.1, recover: 0.45 },
  },
  /** Low at the end of a long lunge, the strings under the shuttle. */
  badmintonLunge: {
    ready: { hand: [0.35, 0, 0.55], head: [0.2, 0.6, 0.8], palm: [0, 0.6, 0.8] },
    back: { hand: [0.35, -0.4, 0.6], head: [0.2, -0.3, 0.9], palm: [0, 0.9, 0.3] },
    contact: { hand: [0.3, -0.25, 0.85], head: [0.15, 0, 1], palm: [0, 1, 0.1] },
    finish: { hand: [0.25, -0.05, 0.9], head: [0.1, 0.4, 0.9], palm: [0, 0.9, -0.4] },
    turn: [15, 0], bow: 20, knees: [30, 85],
    step: { foot: "racket", ahead: 0.95 },
    seconds: { set: 0.5, back: 0.15, swing: 0.3, hold: 0.15, recover: 0.7 },
  },
  /** High overhead like a throw, the strings a little open, and down across the body. */
  badmintonClear: {
    ready: { hand: [0.5, 0.3, -0.15], head: [0.1, 0.9, 0.3], palm: [0.2, 0, 1] },
    back: { hand: [0.3, 0.25, -0.35], head: [0.1, -0.9, -0.3], palm: [1, 0, 0] },
    contact: { hand: [0.15, 0.9, 0.15], head: [0, 1, 0.05], palm: [0, 0.25, 1] },
    finish: { hand: [-0.55, -0.35, 0.5], head: [-0.5, -0.8, 0.1], palm: [-0.5, 0.2, -0.8] },
    turn: [45, 25], bow: 5, knees: [35, 10],
    seconds: { set: 0.6, back: 0.2, swing: 0.3, hold: 0.1, recover: 0.5 },
  },
  /** From below the table's height up and over the ball with closed strings. */
  tableTennisTopspin: {
    ready: { hand: [0.55, -0.4, 0.25], head: [0.7, 0.1, 0.7], palm: [0, 0, 1] },
    back: { hand: [0.55, -0.8, -0.1], head: [0.9, -0.5, 0.1], palm: [0.1, -0.3, 0.95] },
    contact: { hand: [0.45, -0.35, 0.5], head: [0.95, 0.2, 0.25], palm: [0, -0.4, 1] },
    finish: { hand: [-0.1, 0.2, 0.6], head: [-0.2, 0.8, 0.6], palm: [-0.8, -0.5, 0.4] },
    turn: [35, 15], bow: 15, knees: [55, 40],
    seconds: { set: 0.4, back: 0.15, swing: 0.28, hold: 0.08, recover: 0.4 },
  },
  /** From above the shoulder down to a ball at the knee of the leading leg. */
  squashDrive: {
    ready: { hand: [0.5, 0.25, -0.15], head: [0.1, 1, 0], palm: [0.7, 0, 0.7] },
    back: { hand: [0.65, -0.05, -0.4], head: [0.3, 0.6, -0.7], palm: [0.8, 0.4, 0.4] },
    contact: { hand: [0.5, -0.65, 0.5], head: [0.95, -0.15, 0.25], palm: [0, 0.12, 1] },
    finish: { hand: [-0.35, 0.3, 0.5], head: [-0.2, 0.9, -0.4], palm: [-0.9, 0, 0.4] },
    turn: [45, 15], bow: 25, knees: [55, 70],
    step: { foot: "other", ahead: 0.6 },
    seconds: { set: 0.5, back: 0.18, swing: 0.32, hold: 0.1, recover: 0.6 },
  },
  /** Side-on beside a ball that has come off the glass, with a compact lift. */
  padelGlassReturn: {
    ready: { hand: [0.55, -0.2, -0.2], head: [0.3, 0.8, -0.5], palm: [0.9, 0.1, 0.4] },
    back: { hand: [0.6, -0.6, -0.3], head: [0.5, 0, -0.85], palm: [0.85, 0.2, 0.5] },
    contact: { hand: [0.55, -0.5, 0.45], head: [0.95, 0, 0.2], palm: [0, 0.2, 1] },
    finish: { hand: [-0.05, 0.1, 0.65], head: [0.1, 0.9, 0.4], palm: [-0.6, 0.5, 0.6] },
    turn: [45, 10], bow: 15, knees: [60, 45],
    step: { foot: "other", ahead: 0.35 },
    seconds: { set: 0.7, back: 0.2, swing: 0.36, hold: 0.1, recover: 0.6 },
  },
};
