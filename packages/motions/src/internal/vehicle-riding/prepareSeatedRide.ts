import { compileFittedSteps } from "../motion-compiler/composition/compileFittedSteps";

/** Ride the fitted seat over its own clock, yielding the upper body to overlays. */
export const prepareSeatedRide: ReturnType<typeof compileFittedSteps<"seatedRide">> =
  compileFittedSteps("seatedRide", {
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    yields: [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ],
  });
