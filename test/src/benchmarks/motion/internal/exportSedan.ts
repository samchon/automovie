import * as archetypes from "@automovie/archetypes";

import type { IDeclaredArchetype } from "./IDeclaredArchetype.ts";
import { declareArchetype } from "./declareArchetype.ts";

/** A sedan of chosen sizes, metres, kilograms and degrees. */
export function exportSedan(): IDeclaredArchetype {
  const params = {
    kind: "sedan",
    model: "corolla",
    drive: "left",
    steeringDiameter: 0.37,
    steeringAngle: 22,
    pedalTravel: 0.05,
    bonnetSwing: 52,
    recline: 28,
    bumpTravel: 0.075,
    droopTravel: 0.08,
    seatHeight: 0.28,
    pedalPlane: 60,
    seatAft: 0.85,
    hipAboveSeat: 0.0975,
    frontOverhang: 0.9,
    steeringRatio: 16,
    lockTurns: 2.4,
    bootSwing: 90,
    wheelDiameter: 0.632,
    measurements: {
      corolla: { height: 1.445, mass: 1360 },
      camry: { length: 4.9, mass: 1580 },
    },
  } as const;
  return declareArchetype(archetypes, "Car", "car", {
    create: params,
    part: params,
    seed: 42,
  });
}
