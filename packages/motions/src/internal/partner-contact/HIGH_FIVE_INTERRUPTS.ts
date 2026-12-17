import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** A meeting yields to a stand, a touch or a walk after the hands part. */
export const HIGH_FIVE_INTERRUPTS: ReturnType<typeof defineHumanCuts> =
  defineHumanCuts({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "touch", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
    ],
  });
