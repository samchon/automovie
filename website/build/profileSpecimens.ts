/**
 * Authored measurements, in metres and kilograms, of the objects the motion
 * profile fixtures put in a performer's hands or path. An archetype refuses a
 * declaration that leaves out a measurement it has no sourced default for.
 */
export const PROFILE_SPECIMENS = {
  knife: { kind: "knife", bladeLength: 0.178, bladeWidth: 0.031, hiltLength: 0.1236, balance: 0.01, mass: 0.32 },
  bat: { kind: "bat", diameter: 0.065, handleDiameter: 0.024 },
  waterBottle: {
    kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 0.065,
    neckDiameter: 0.028, neckHeight: 0.04, mass: 0.023,
  },
  glass: { kind: "glass", wall: 0.003, height: 0.12, diameter: 0.075, mass: 0.23 },
  cup: { kind: "cup", wall: 0.003, handleLoop: 0.034, handleOpening: 0.026, handleDiameter: 0.009 },
  cymbal: {
    height: 0.85, thickness: 0.002, joint: 0.18, leg: 0.009, bellRadius: 0.055,
    bellRise: 0.022, mastRadius: 0.011, reach: 0.25, mass: 3,
  },
  violin: { scroll: 0.09, mass: 0.45 },
  violinBow: {
    radius: 0.004, grip: 0.042, frogWidth: 0.038, frogDepth: 0.013,
    tipWidth: 0.01, ribbonThickness: 0.001, ribbonWidth: 0.008,
  },
  gamingChip: { diameter: 0.039, thickness: 0.0033, mass: 0.01 },
  playingCard: { thickness: 0.0003, mass: 0.0018 },
  fingerRing: { wire: 0.002, mass: 0.005 },
  infant: { length: 0.46, head: 0.12, width: 0.14, depth: 0.12, mass: 4, headMass: 1 },
  lugWrench: { mass: 1.1 },
  trolley: { handleHeight: 1, length: 1.15, width: 0.61, handleSpacing: 0.61, gripDiameter: 0.03, mass: 23 },
  coffeeTable: { kind: "coffee", height: 0.425, mass: 14 },
} as const;
