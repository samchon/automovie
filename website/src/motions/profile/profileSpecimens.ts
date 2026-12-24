/**
 * Authored measurements, in metres and kilograms, of the objects the motion
 * profile fixtures put in a performer's hands or path. An archetype refuses a
 * declaration that leaves out a measurement it has no sourced default for, so
 * only those stand here. Every other size is the archetype's own reference.
 *
 * @todo Waits for each archetype named here to publish a whole reference object
 *   with its source, mass included. Then a caller names the kind and this table
 *   goes.
 */
export const PROFILE_SPECIMENS = {
  knife: { kind: "knife", bladeLength: 0.178, bladeWidth: 0.031, hiltLength: 0.1236, balance: 0.01, mass: 0.32 },
  bat: { kind: "bat", diameter: 0.065, handleDiameter: 0.024 },
  waterBottle: { kind: "waterBottle", mass: 0.023, neckDiameter: 0.028 },
  /** A preserving jar for one hand, without an archetype yet. */
  jar: { diameter: 0.075, height: 0.12 },
  cup: { kind: "cup" },
  cymbal: {
    height: 0.85, thickness: 0.002, joint: 0.18, leg: 0.009, bellRadius: 0.055,
    bellRise: 0.022, mastRadius: 0.011, reach: 0.25, mass: 3,
  },
  violin: { scroll: 0.09, mass: 0.45 },
  violinBow: {
    radius: 0.004, grip: 0.042, frogWidth: 0.038, frogDepth: 0.013,
    tipWidth: 0.01, ribbonThickness: 0.001, ribbonWidth: 0.008,
  },
  /** A walking plough with a beam 0.45 m high and handles at the hip. */
  plough: { kind: "plough", length: 2, width: 0.25, height: 0.45, handleHeight: 0.95, handleSpread: 0.6, mass: 70 },
  gamingChip: { diameter: 0.039, thickness: 0.0033, mass: 0.01 },
  playingCard: { thickness: 0.0003, mass: 0.0018 },
  fingerRing: { wire: 0.002, mass: 0.005 },
  infant: { length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 },
  lugWrench: { mass: 1.1 },
  wheelFastener: { mass: 0.24 },
  trolley: { handleHeight: 1, length: 1.15, width: 0.61, handleSpacing: 0.61, gripDiameter: 0.03, mass: 23 },
  coffeeTable: { kind: "coffee", height: 0.425, mass: 14 },
  /** A square table for two, 0.8 m deep like every dining table. */
  smallTable: { kind: "dining", height: 0.75, length: 0.8, mass: 20 },
  workbench: { kind: "workbench", mass: 52 },
  laptop: {
    model: "air13", margin: 0.008, lidThickness: 0.006, lidMass: 0.39,
    palmRest: { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 },
  },
  officeChair: { kind: "office", mass: 14 },
  comb: { length: 0.133, width: 0.026, thickness: 0.0035, mass: 0.015 },
  toothbrush: { length: 0.185, width: 0.011, mass: 0.021, headLength: 0.028, headHeight: 0.017 },
  razor: { model: "gilletteMach3", width: 0.014, headWidth: 0.04, headHeight: 0.0224, headLength: 0.015 },
  washbasin: {
    mass: 16, rim: 0.865, floorThickness: 0.015, tapDiameter: 0.04, spoutDiameter: 0.02,
    leverWidth: 0.015, leverHeight: 0.012, leverDepth: 0.09,
  },
  shower: {
    threshold: 0.013, wallHeight: 2, wall: 0.05, seatThickness: 0.03, seatGap: 0.075,
    mass: 85, valveRadius: 0.03, valveProjection: 0.04, sprayHeight: 1.9, sprayReach: 0.15,
    headRadius: 0.06, headThickness: 0.03, armRadius: 0.01, drainRadius: 0.05, drainRise: 0.002,
  },
  handTowel: { model: "towel", width: 0.5, length: 0.7, thickness: 0.0045, arealMass: 0.55 },
  /** 24 by 36 inches, its glass starting 40 inches above the floor. */
  wallMirror: { kind: "wall", size: "24x36", bottom: 1.016, mass: 9 },
  plyoBox: { kind: "wood", height: 0.6, width: 0.7, depth: 0.55, mass: 19 },
  lowWall: { kind: "low", height: 0.8, length: 2, thickness: 0.3, mass: 600 },
  partition: { kind: "full", height: 2.4, length: 1.2, thickness: 0.12, mass: 160 },
  /** A blanket for the lap, as wide as two hands take it. */
  lapBlanket: { kind: "throw", width: 0.7, length: 1, thickness: 0.02, arealMass: 0.4 },
} as const;

/**
 * Authored cloth solver of the profiled towel and blanket, with steps for 16
 * seconds of film.
 *
 * @todo Waits for `physics` to choose the step, the iterations and the
 *   compliance from a measured textile and the allowed error, and to report the
 *   error it reached. Then the towel and the blanket name their textile and this
 *   record goes.
 */
export const PROFILE_CLOTH_SOLVER = {
  fixedStepDuration: 1 / 480,
  referenceSpeed: 0.6,
  maxSteps: 8000,
  gravity: { x: 0, y: -9.80665, z: 0 },
  drag: 0.3,
  iterations: 4,
  stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
  compliance: { structural: 0.000001, shear: 0.00002, bend: 0.0005 },
} as const;
