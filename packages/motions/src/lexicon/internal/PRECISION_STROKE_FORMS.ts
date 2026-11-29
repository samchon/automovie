import type { PrecisionStrokeForms } from "./PrecisionStrokeForms";

/*
 * Every precision stroke row's fixed form by the row's name: the working point
 * the implement meets the ball with, its down, sweep, draw, turn and loft in
 * degrees, the impact second and the one-handed or bridged grip. The rows of
 * `HumanPrecisionSport` are built from these forms, and
 * `PrecisionStrokeForms.address` reads a row's form here by its name, so the
 * table is the one owner of each form and no lookup depends on which row module
 * was loaded first.
 */
export const PRECISION_STROKE_FORMS: Readonly<
  Record<string, PrecisionStrokeForms.IForm>
> = {
  baseballHit: {
    point: "strike",
    down: 4,
    sweep: 75,
    draw: 0,
    turn: 18,
    loft: 8,
    impact: 0.55,
  },
  cricketDrive: {
    point: "blade",
    down: 76,
    sweep: 55,
    draw: 0,
    turn: 9,
    loft: 0,
    impact: 0.55,
  },
  tennisForehandReturn: {
    point: "face",
    down: -21,
    sweep: 53,
    draw: 0,
    turn: 14,
    loft: 18,
    impact: 0.55,
    oneHand: true,
  },
  tableTennisForehand: {
    point: "face",
    down: -10,
    sweep: 60,
    draw: 0,
    turn: 20,
    loft: 10,
    impact: 0.3,
    oneHand: true,
  },
  squashDrive: {
    point: "face",
    down: 10,
    sweep: 70,
    draw: 0,
    turn: 20,
    loft: 8,
    impact: 0.45,
    oneHand: true,
  },
  padelForehand: {
    point: "face",
    down: -15,
    sweep: 55,
    draw: 0,
    turn: 15,
    loft: 12,
    impact: 0.5,
    oneHand: true,
  },
  badmintonClear: {
    point: "face",
    down: -70,
    sweep: 80,
    draw: 0,
    turn: 20,
    loft: 40,
    impact: 0.45,
    oneHand: true,
  },
  fieldHockeyHit: {
    point: "blade",
    down: 70,
    sweep: 60,
    draw: 0,
    turn: 15,
    loft: 0,
    impact: 0.45,
  },
  // Tour players take the full swing back in 21 frames and down in 7 at 30
  // fps, 3:1, 0.70 s and 0.23 s (Novosel and Garrity 2004, Tour Tempo).
  golfDrive: {
    point: "face",
    down: 72,
    sweep: 102,
    draw: 0,
    turn: 25,
    loft: 13,
    impact: 0.93,
    tempo: 3,
  },
  golfChip: {
    point: "face",
    down: 78,
    sweep: 31,
    draw: 0,
    turn: 6,
    loft: 28,
    impact: 0.52,
  },
  // A putt's stroke goes back in 18 frames and through in 9 at 30 fps, 2:1,
  // 0.6 s and 0.3 s (Novosel and Garrity 2004); Trackman's tour average
  // putting tempo is 1.9 to 2.1.
  golfPutt: {
    point: "face",
    down: 79,
    sweep: 0,
    draw: 0.35,
    turn: 2,
    loft: 0,
    impact: 0.9,
    tempo: 2,
  },
  volleyballServe: {
    point: "palm",
    down: -70,
    sweep: 70,
    draw: 0,
    turn: 15,
    loft: 20,
    impact: 0.5,
    oneHand: true,
    bare: true,
  },
  volleyballSet: {
    point: "palm",
    down: -80,
    sweep: 25,
    draw: 0,
    turn: 0,
    loft: 65,
    impact: 0.4,
    oneHand: true,
    bare: true,
  },
  volleyballSpike: {
    point: "palm",
    down: -55,
    sweep: 90,
    draw: 0,
    turn: 20,
    loft: -12,
    impact: 0.5,
    oneHand: true,
    bare: true,
  },
  volleyballDig: {
    point: "palm",
    down: 35,
    sweep: 25,
    draw: 0,
    turn: 0,
    loft: 60,
    impact: 0.4,
    oneHand: true,
    bare: true,
  },
  cueStroke: {
    point: "tip",
    down: 0,
    sweep: 0,
    draw: 0.4,
    turn: 0,
    loft: 0,
    impact: 0.48,
  },
};
